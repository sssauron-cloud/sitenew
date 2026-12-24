import {money} from './math.mjs'

export function examples(d){
 if(d.levels?.length||d.specials?.length)return
 d.levels=[
  {name:'Знакомство',KZT:100000,bonus:'Палитра оттенков\nГид по ассортименту'},
  {name:'Коллекция',KZT:300000,bonus:'Палитра оттенков\nНабор для выкладки'},
  {name:'Витрина',KZT:800000,bonus:'Материалы для витрины\nОбучение команды'}
 ]
 d.specials=[{KZT:1200000,name:'Консультация визажиста',bonus:'Подбор ассортимента для вашей точки продаж.'},{KZT:2500000,name:'Презентация коллекции',bonus:'Встреча с командой бренда в вашем магазине.'}]
}
function carton(big,logo){
 if(!big)return `<svg viewBox="0 0 220 151" aria-hidden="true" class="small">
 <defs><linearGradient id="packBody"><stop stop-color="#fff7ef"/><stop offset="1" stop-color="#edc9bc"/></linearGradient>
 <linearGradient id="packBand"><stop stop-color="#bc8553"/><stop offset=".45" stop-color="#ffe6af"/><stop offset="1" stop-color="#c79862"/></linearGradient></defs>
 <ellipse cx="112" cy="134" rx="95" ry="8" fill="#815f48" opacity=".12"/>
 <path d="M14 64L60 38 206 49 160 77Z" fill="#fff4e8"/>
 <path d="M160 77L206 49V108L160 138Z" fill="#cfa794"/>
 <g transform="matrix(1 .089 0 1 14 64)"><rect width="146" height="61" fill="url(#packBody)"/>
 <rect x="16" width="16" height="61" fill="url(#packBand)"/>
 <image href="${logo}" x="55" y="18" width="68" height="27"/></g>
 <path d="M30 65L76 39 92 40 46 67Z" fill="url(#packBand)"/>
 </svg>`
 const id=big?'large':'small'
 const gradient=(key,colors,vertical=false)=>`<linearGradient id="${id}-${key}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
 const fill=k=>'url(#'+id+'-'+k+')'
 return `<svg viewBox="0 0 280 220" aria-hidden="true" class="${id}">
 <defs>
 ${gradient('front',big?['#f9e1dd','#f1d0ca','#e4b9b2']:['#fff8ed','#f7ebdc','#ecd6c2'])}
 ${gradient('side',big?['#bd8984','#d6a6a3','#c69691']:['#c7a793','#e2c5ac','#d2b39a'])}
 ${gradient('top',big?['#fff4ef','#fae4de']:['#fffdf9','#fff2de'],true)}
 ${gradient('satin',['#b47c52','#ffe6ac','#d19d67','#fff1c7','#bc8553'])}
 ${gradient('shade',['#633729','#63372900'],true)}
 <filter id="${id}-blur" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>
 </defs>
 <ellipse cx="145" cy="185" rx="113" ry="15" opacity=".24" fill="#724635" filter="${fill('blur')}"/>
 <path fill="${fill('side')}" d="M177 77l78-37v119l-78 41z"/>
 <g transform="matrix(1 .12 0 1 25 60)">
 <path fill="${fill('front')}" d="M0 0H152V122H0z"/>
 <path fill="${fill('shade')}" opacity=".24" d="M0 20h152v12H0z"/>
 <path fill="${fill('front')}" d="M-3 -4h157v24H-3z"/>
 <path fill="${fill('satin')}" d="M-3 16h157v2H-3zM17 -3h16v125H17z"/>
 <image href="${logo}" x="50" y="52" width="84" height="33" opacity=".83"/>
 </g>
 <path fill="${fill('side')}" d="M179 74l79-39v24l-79 39z"/>
 <path fill="#68372d" opacity=".18" d="M178 98l77-38v5l-77 38z"/>
 <path fill="#d6ad76" d="M179 94l79-39v2l-79 39z"/>
 <path fill="${fill('top')}" d="M22 56l78-39 158 18-79 39z"/>
 <path fill="${fill('satin')}" d="M42 58l78-39 16 2-78 39z"/>
 <path fill="#fff" opacity=".65" d="M22 56l157 18v2L22 58z"/>
 </svg>`
}
function flower(index){
 const petals=[6,9,14][index%3]
 const ring=(count,r,angle)=>Array.from({length:count},(_,i)=>
  `<path transform="rotate(${angle+360*i/count}) scale(${r})" d="M0 0C-16-18 -25-58 0-69C25-58 16-18 0 0ZM0 0Q-6-32 0-59Q6-32 0 0"/>`).join('')
 return `<svg class="bloom" viewBox="-78 -78 156 156" aria-hidden="true">
  <g stroke="currentColor" stroke-width=".95" fill="#fffaf4" fill-opacity=".47">
  ${ring(petals,1,15)}${ring(petals,.66,15+180/petals)}
  <circle r="11"/><circle r="6" fill="currentColor"/></g></svg>`
}
export function ruleText(rule,c){
 const {title,minimum,step,kind}=rule
 const heading=title+(minimum?' от '+money(minimum,c):'')
 const gift=!step?'':kind==='repeat'?'1 тестер за каждые '+step+' шт. одной позиции. Оттенки считаются отдельно.':minimum?'К каждой позиции в чеке добавим тестеры — по '+step+' шт., даже если вы купили одну единицу. Каждый оттенок считается отдельно.':'Уточните условия по тестерам у менеджера.'
 return '<b>'+heading+'</b><p class="welcome-bonus">'+(kind==='first'?'Стандартные бонусы для знакомства с продукцией. ':'')+gift+'</p>'
}
export function partner(d,a,c,esc,demo){
 const root=document.querySelector('#partner'),m=n=>money(n,c).replaceAll(' ','\u00a0')
 const visible=list=>(list||[]).filter(l=>!l.hidden&&l[c]!=null).sort((x,y)=>x[c]-y[c])
 const levels=visible(d.levels),specials=visible(d.specials)
 const products=d.products.filter(p=>!p.hidden&&d.categories.some(x=>x.id===p.category&&!x.hidden))
 function pack(key,label){
  const sizes=products.map(p=>p[key]).filter(Boolean)
  const min=Math.min(...sizes),max=Math.max(...sizes)
  return '<figure>'+carton(key==='big',esc(d.logo))+'<figcaption>'+label+'</figcaption><small>'+(sizes.length?(min===max?min:min+'–'+max)+' шт.':'По запросу')+'</small></figure>'
 }
 const hasBoxes=products.some(p=>p.big||p.small)
 let badge=document.querySelector('#purchase')
 if(!badge){
  badge=document.createElement('div');badge.id='purchase'
  document.querySelector('#intro').after(badge)
 }
 badge.innerHTML=ruleText(a.rule,c)
 const copy=d.marketingText||{}
 const label=(key,fallback)=>esc(copy[key]?.trim()||fallback)
 const progress=threshold=>a.total>=threshold?label('reached','Порог достигнут'):label('more','Ещё')+' '+m(threshold-a.total)
 const from=label('from','От'),current=label('current','Ваш пакет')
 const next=a.next
 const old=root.querySelector('.tiers')?.scrollLeft||0
 root.innerHTML=(demo?'<div class="example">Демонстрация · Пороги пакетов и подарки условные. Отправка отключена. <a href="/?catalog">Открыть рабочий каталог</a></div>':'')+
 `<div class="packing">
 <div><h3>Заказ упаковками и коробками</h3><p>${hasBoxes?'Нажмите «+ упаковка» или «+ коробка» в карточке товара. На каждой кнопке указано, сколько штук добавится в заказ.':'Вместимость упаковок и коробок уточните у менеджера.'} Внутри — один товар одного оттенка.</p></div>
 <div class="cartons">${pack('small','Упаковка')}${pack('big','Коробка')}</div></div>
 <div class="benefits"><div class="row"><h2>${label('title','Маркетинговая поддержка')}</h2>${a.level?'<b>'+current+' · '+esc(a.level.name)+'</b>':''}</div>
 ${next?'<p class="remaining">'+label('remaining','До пакета «{пакет}» осталось').replaceAll('{пакет}',()=>esc(next.name))+' <b>'+m(next[c]-a.total)+'</b></p>':''}
 ${levels.length?'<div class="tiers">'+levels.map((l,i)=>`<section class="${a.level===l?'current':''}">
 <div class="tier-head">${flower(i)}<span>${label('package','Пакет')} ${String(i+1).padStart(2,'0')}</span>
 <h3>${esc(l.name)}</h3><b>${from} ${m(l[c])}</b></div>
 <ul>${(l.bonus||'').split('\n').filter(Boolean).map(s=>'<li>'+esc(s)+'</li>').join('')}</ul>
 <footer><span>${a.level===l?'✓ '+current:progress(l[c])}</span>
 <progress aria-label="Прогресс закупки" value="${a.total}" max="${l[c]||1}"></progress></footer></section>`).join('')+'</div>':
 '<p>'+(d.tester?'Тестеры в подарок · '+a.testers+' шт.':'Условия предоставления материалов для магазина уточните у менеджера.')+'</p>'}
 </div>
 <div class="specials">${specials.length?specials.map((l,i)=>`<section>${flower(i+1)}<b>${from} ${m(l[c])}</b><h3>${esc(l.name)}</h3><p>${esc(l.bonus)}</p><strong>${progress(l[c])}</strong></section>`).join(''):
 '<section><h3>Крупный заказ</h3><p>Укажите объём закупки в заявке. Менеджер уточнит, какая поддержка доступна вашему магазину.</p></section>'}</div>`
 if(old&&root.querySelector('.tiers'))root.querySelector('.tiers').scrollLeft=old
}


