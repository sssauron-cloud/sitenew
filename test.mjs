import assert from 'node:assert/strict'
import fs from 'node:fs'
import {calculate,expr} from './public/math.mjs'
import {sync,route} from './crm.mjs'
const d=JSON.parse(fs.readFileSync('seed.json')),p=d.products[0]
p.prices={KZT:[2000,4000],USD:[4.5,9],RUB:[390,790]}
p.small=6;p.big=12
d.levels=[{name:'A',KZT:40000},{name:'B',KZT:60000}];d.tester=20
const calc=(q,c='KZT')=>calculate(d,{[p.id]:q},c)
for(let [c,expected] of Object.entries({KZT:[40000,80000,40000],USD:[90,180,90],RUB:[7800,15800,8000]})){
 const a=calc(20,c);assert.deepEqual([a.total,a.revenue,a.profit],expected)
 assert.equal(a.lines[0].pack,'1 бол. кор. + 1 мал. кор. + 2 шт.')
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
assert.equal(calc(40).testers,1);d.repeat=true;assert.equal(calc(40).testers,2)
assert.throws(()=>calc(-2));assert.throws(()=>calc(1.5))
for(let s of ['total','process.exit()','1/0','q+',''])assert.throws(()=>expr(s,{q:1}))
assert.equal(expr('if(q>=20,round(500*10%),0)',{q:20}),50)
p.prices.USD=[];assert.deepEqual(calc(10,'USD').bad,[p.id])
console.log('Calculations, packages, missing prices, formula restrictions, six mocked CRM routes passed')
