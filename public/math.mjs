export function expr(source,vars){
 const t=source.replace(/\s+/g,'').match(/\d+(?:\.\d+)?|[a-z]+|>=|<=|==|!=|./g)||[]
 if(!t.length||t.length>150)throw Error('Проверьте длину формулы')
 let i=0
 function take(x){if(t[i++]!==x)throw Error('Ожидается '+x)}
 function parse(min=0){
  let a=t[i++],v
  if(a==='('){v=parse();take(')')}
  else if(a==='-')v=-parse(4)
  else if(a==='round'||a==='if'){
   take('(');v=parse()
   if(a==='if'){take(',');let yes=parse();take(',');let no=parse();v=v?yes:no}
   else v=Math.round(v)
   take(')')
  }else if(/^\d/.test(a))v=Number(a)
  else if(Object.hasOwn(vars,a))v=vars[a]
  else throw Error('Недопустимая переменная '+a)
  if(t[i]==='%'){v/=100;i++}
  while(true){
   const op=t[i],k=['<','>','<=','>=','==','!='].includes(op)?1:['+','-'].includes(op)?2:['*','/'].includes(op)?3:0
   if(k<=min)break
   i++;const b=parse(k)
   if(op==='/'&&!b)throw Error('Деление на ноль')
   v={'+':v+b,'-':v-b,'*':v*b,'/':v/b,'<':+(v<b),'>':+(v>b),'<=':+(v<=b),'>=':+(v>=b),'==':+(v===b),'!=':+(v!==b)}[op]
  }
  if(!Number.isFinite(v)||Math.abs(v)>1e14)throw Error('Ошибка расчёта')
  return v
 }
 const result=parse()
 if(i!==t.length)throw Error('Проверьте синтаксис')
 return result
}
export const available=(p,c)=>p&&!p.hidden&&p.status!=='Нет в наличии'&&[0,1].every(i=>Number.isFinite(p.prices[c]?.[i])&&p.prices[c][i]>0)
export function calculate(d,cart,c){
 const f=d.formula,k=d.coef[c]??1,lines=[],bad=[],groups=new Map()
 let sum=0,retail=0,count=0,testers=0
 for(const [id,q] of Object.entries(cart)){
  if(!Number.isSafeInteger(q)||q<1||q>999999)throw Error('Количество от 1 до 999999')
  const p=d.products.find(x=>x.id===id)
  if(!available(p,c)||!d.categories.some(x=>x.id===p.category&&!x.hidden)){bad.push(id);continue}
  const [w,r]=p.prices[c],cost=expr(f.cost,{q,w,r,k}),sales=expr(f.sales,{q,w,r,k,cost})
  if(cost<=0||sales<0)throw Error('Проверьте стоимость позиции')
  let n=q,boxes=[]
  for(const [key,label] of [['big','бол.'],['small','мал.']]){
   let size=p[key];if(size&&n>=size){boxes.push(Math.floor(n/size)+' '+label+' кор.');n%=size}
  }
  if(n)boxes.push(n+' шт.')
  lines.push({p,q,w,cost,sales,pack:boxes.join(' + ')})
  count+=q;sum+=cost;retail+=sales
  let g=d.group?p.title:id;groups.set(g,(groups.get(g)||0)+q)
 }
 if(d.tester)for(let n of groups.values())testers+=d.repeat?Math.floor(n/d.tester):+(n>=d.tester)
 const vars={sum,retail,count,testers,k}
 for(let key of ['discount','total','revenue','profit'])vars[key]=count?expr(f[key],vars):0
 if(count&&(vars.total<=0||vars.discount<0||vars.revenue<0))throw Error('Недопустимый итог')
 const levels=d.levels.filter(l=>!l.hidden&&l[c]!=null).sort((a,b)=>a[c]-b[c])
 const extras=(d.specials||[]).filter(l=>!l.hidden&&l[c]!=null&&count&&vars.total>=l[c])
 return {...vars,lines,bad,extras,level:levels.filter(l=>l[c]<=vars.total).at(-1),next:levels.find(l=>l[c]>vars.total)}
}
export function money(n,c){return n.toLocaleString('ru-RU',{minimumFractionDigits:c==='USD'?2:0,maximumFractionDigits:2})+' '+({KZT:'₸',USD:'$',RUB:'₽'})[c]}
export function summary(d,a,c,person){
 const m=n=>money(n,c)
 return [d.message+' · '+c,...Object.values(person).filter(Boolean),'',...a.lines.map(({p,q,w,cost,pack})=>[p.sku,p.title,p.shade].join(' ')+'\n'+q+' × '+m(w)+' = '+m(cost)+' · '+pack),'','К оплате '+m(a.total)+' · '+c,'Выручка по РРЦ '+m(a.revenue),'Валовая прибыль '+m(a.profit),'Поддержка '+(a.level?.name||'—')+' '+(a.level?.bonus||''),...(a.extras||[]).map(l=>l.name+' · '+(l.bonus||'')),'Тестеры '+a.testers].join('\n')
}

