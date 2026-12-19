import {money} from './math.mjs'

export function examples(d){
 d.levels=[
  {name:'Знакомство',KZT:100000,bonus:'Палитра оттенков\nГид по ассортименту'},
  {name:'Коллекция',KZT:300000,bonus:'Палитра оттенков\nНабор для выкладки'},
  {name:'Витрина',KZT:800000,bonus:'Материалы для витрины\nОбучение команды'}
 ]
 d.specials=[{KZT:1200000,name:'Консультация визажиста',bonus:'Подбор ассортимента для вашей точки продаж.'},{KZT:2500000,name:'Презентация коллекции',bonus:'Встреча с командой бренда в вашем магазине.'}]
 for(const p of d.products){
  const example={gloss:[12,72],mascara:[12,144],blush:[6,48],contour:[6,36]}[p.category]||[10,50]
  if(p.small==null&&p.big==null)[p.small,p.big]=example
 }
}
function carton(big,logo){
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
 badge.textContent=d.minimum[c]?'Минимальная закупка от '+m(d.minimum[c]):d.recommend[c]?'Рекомендуем первую закупку от '+m(d.recommend[c]):''
 const progress=threshold=>a.total>=threshold?'Порог достигнут':'Ещё '+m(threshold-a.total)
 const next=a.next
 const old=root.querySelector('.tiers')?.scrollLeft||0
 root.innerHTML=(demo?'<div class="example">Демонстрация · Упаковки, суммы и подарки условные. Отправка отключена. <a href="/">Вернуться в каталог</a></div>':'')+
 `<div class="packing">
 <div><h3>Заказ коробками</h3><p>${hasBoxes?'В карточке товара выберите «+ малая» или «+ большая». На кнопке указано, сколько штук добавится в заказ.':'Уточните у менеджера, сколько штук в коробке для выбранного товара.'} В одной коробке — один товар и один оттенок.</p></div>
 <div class="cartons">${pack('small','Малая коробка')}${pack('big','Большая коробка')}</div></div>
 <div class="benefits"><div class="row"><h2>Маркетинговая поддержка</h2>${levels.length?'<b>'+(a.level?'Ваш пакет · '+esc(a.level.name):'Пакет пока не выбран')+'</b>':''}</div>
 ${next?'<p class="remaining">До пакета «'+esc(next.name)+'» осталось <b>'+m(next[c]-a.total)+'</b></p>':''}
 ${levels.length?'<div class="tiers">'+levels.map((l,i)=>`<section class="${a.level===l?'current':''}">
 <h3><b>${i+1}</b>${esc(l.name)}</h3><p>От ${m(l[c])}</p><strong>${a.level===l?'Ваш пакет':progress(l[c])}</strong>
 ${(l.bonus||'').split('\n').filter(Boolean).map(s=>'<div>✓　'+esc(s)+'</div>').join('')}</section>`).join('')+'</div>':
 '<p>'+(d.tester?'Тестеры в подарок · '+a.testers+' шт.':'Условия получения тестеров и материалов для магазина уточните у менеджера.')+'</p>'}
 </div>
 <div class="specials">${specials.length?specials.map(l=>`<section><b>От ${m(l[c])}</b><h3>${esc(l.name)}</h3><p>${esc(l.bonus)}</p><strong>${progress(l[c])}</strong></section>`).join(''):
 '<section><h3>Крупный заказ</h3><p>Укажите объём закупки в заявке. Менеджер уточнит, какая поддержка доступна вашему магазину.</p></section>'}</div>`
 if(old&&root.querySelector('.tiers'))root.querySelector('.tiers').scrollLeft=old
}

