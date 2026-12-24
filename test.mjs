import assert from 'node:assert/strict'
import fs from 'node:fs'
import {calculate,expr,receiptLines,summary} from './public/math.mjs'
import {sync,route} from './crm.mjs'
const d=JSON.parse(fs.readFileSync('seed.json')),p=d.products[0]
p.prices={KZT:[2000,4000],USD:[4.5,9],RUB:[390,790]}
p.small=6;p.big=12
d.levels=[{name:'A',KZT:40000},{name:'B',KZT:60000}];d.tester=20
const calc=(q,c='KZT')=>calculate(d,{[p.id]:q},c,"first")
for(let [c,expected] of Object.entries({KZT:[40000,80000,40000],USD:[90,180,90],RUB:[7800,15800,8000]})){
 const a=calc(20,c);assert.deepEqual([a.total,a.revenue,a.profit],expected)
 assert.equal(a.lines[0].pack,'1 кор. + 1 уп. + 2 шт.')
 for(let country of ['Казахстан','Россия']){
 const code=country==='Россия'?'cis':'kz',pipeline={category:code,stage:'NEW',owner:'1'}
 assert.equal(route(country),code)
 let created=0,rows=0
 const o={uid:'test',person:{country,phone:'123'},rows:[{PRODUCT_ID:1,PRICE:calc(20).lines[0].w,QUANTITY:20}],total:calc(20).total,text:c+' '+a.total}
 async function mock(method,b){
 if(method==='crm.deal.list')return created?[{ID:42}]:[]
 if(method==='crm.duplicate.findbycomm')return {COMPANY:[1],CONTACT:[2]}
 if(method==='crm.deal.add'){created++;assert.equal(b.fields.CATEGORY_ID,code);assert.equal(b.fields.CURRENCY_ID,'KZT');assert.equal(b.fields.OPPORTUNITY,40000);assert.ok(b.fields.COMMENTS.includes(c));return 42}
 assert.equal(method,'crm.deal.productrows.set');rows++;assert.equal(b.rows[0].PRICE,2000);return true
 }
 for(let i=0;i<2;i++)await sync(o,{enabled:true,[code]:pipeline},mock)
 assert.equal(created,1);assert.equal(rows,2)
 }
}
assert.equal(calc(19).level,undefined);assert.equal(calc(20).level.name,'A');assert.equal(calc(21).next.name,'B');assert.equal(calc(30).next,undefined)
assert.equal(calc(40).testers,0)
assert.throws(()=>calc(-2));assert.throws(()=>calc(1.5))
for(let s of ['total','process.exit()','1/0','q+',''])assert.throws(()=>expr(s,{q:1}))
assert.equal(expr('if(q>=20,round(500*10%),0)',{q:20}),50)
p.prices.USD=[];assert.deepEqual(calc(10,'USD').bad,[p.id])
console.log('Calculations, packages, missing prices, formula restrictions, six mocked CRM routes passed')

const live=JSON.parse(fs.readFileSync('seed.json'))
for(const [q,expected] of [[1,0],[19,0],[20,1],[39,1],[40,2],[99,4],[100,5],[101,5]]){
 const order=calculate(live,{g01:q},'KZT','repeat')
 assert.equal(order.testers,expected)
 assert.equal(order.total,3750*q)
 assert.equal(order.rule.minimum,150000)
}
assert.equal(calculate(live,{g01:40,g02:19},'KZT','repeat').testers,2)
const first=calculate(live,{g01:1,g02:79},'KZT','first')
assert.equal(first.total,300000)
assert.equal(first.testers,10)
assert.equal(first.count,80)
assert.equal(calculate(live,{g01:79},'KZT','first').testers,0)
assert.equal(calculate(live,{g01:100},'KZT','first').testers,5)
assert.deepEqual(receiptLines(first).filter(x=>x.gift).map(x=>[x.q,x.cost]),[[5,0],[5,0]])
const message=summary(live,first,'KZT',{})
assert.equal(message.match(/Тестер · /g).length,2)
assert.ok(!message.includes('g01')&&!message.includes('g02'))
assert.equal(calculate(live,{g01:80},'KZT','first').rule.minimum,300000)
console.log('First and repeat purchase rules passed')
for(const p of live.products.filter(p=>!p.hidden)){
 const qty=p.small+(p.big||0)
 const a=calculate(live,{[p.id]:qty},'KZT')
 assert.equal(a.count,qty)
 assert.equal(a.lines[0].pack,p.big?'1 кор. + 1 уп.':'1 уп.')
}
assert.equal(calculate(live,{pf02:828},'KZT').lines[0].pack,'1 кор.')
assert.equal(calculate(live,{pf02:861},'KZT').lines[0].pack,'1 кор. + 1 уп. + 1 шт.')
assert.equal(calculate(live,{br04:2},'KZT').lines[0].pack,'2 уп.')
for(const [currency,tiers] of Object.entries({
 KZT:[[300000,25,5],[600000,60,10],[1000000,110,15]],
 USD:[[1200,60,10,5],[2200,100,20,10],[6600,300,50,25]]
})){
 const data=structuredClone(live)
 const product=data.products[0]
 for(const [i,[threshold]] of tiers.entries()){
  for(const delta of [-0.01,0,0.01]){
   const price=threshold+delta
   product.prices[currency]=[price,price*2]
   const a=calculate(data,{[product.id]:1},currency)
   const index=delta<0?i-1:i
   assert.equal(a.total,price)
   assert.equal(a.level?.[currency],tiers[index]?.[0])
   assert.equal(a.next?.[currency],tiers[index+1]?.[0])
   assert.equal(a.extras.length,0)
   if(index>=0){
    assert.deepEqual(a.level.bonus.match(/[0-9]+/g).map(Number),tiers[index].slice(1))
    assert.ok(summary(data,a,currency,{}).includes(a.level.bonus))
   }
  }
 }
}
console.log('KZT and USD gift tiers passed')
