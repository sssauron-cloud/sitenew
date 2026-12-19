import {money} from './math.mjs'

export function examples(d){
 d.levels=[
  {name:'Знакомство',KZT:100000,bonus:'Палитра оттенков\nГид по ассортименту'},
  {name:'Коллекция',KZT:300000,bonus:'Палитра оттенков\nНабор для выкладки'},
  {name:'Витрина',KZT:800000,bonus:'Материалы для витрины\nОбучение команды'}
 ]
 d.specials=[{KZT:1200000,name:'Консультация визажиста',bonus:'Подбор ассортимента для вашей точки продаж.'},{KZT:2500000,name:'Презентация коллекции',bonus:'Встреча с командой бренда в вашем магазине.'}]
 for(const p of d.products){p.small=10;p.big=50}
}
function carton(big){
 return `<svg viewBox="0 0 144 116" aria-hidden="true" class="${big?'large':''}">
 <ellipse cx="73" cy="107" rx="67" ry="6" fill="#704233" opacity=".09"/>
 <path fill="#bf896d" d="M95 37l39-24v70l-39 24z"/>
 <path fill="#eab89b" d="M8 37h87v70H8z"/>
 <path fill="#f7d4bd" d="M8 37l39-24h87L95 37z"/>
 <path fill="#fff0d9" d="M43 37l39-24h17L60 37v17H43z"/>
 <text x="51" y="79" fill="#5d3235" font-family="Georgia" font-size="17" text-anchor="middle">Sen Sulu</text>
 <path stroke="#ffebdf" stroke-width="4" d="M39 91h25"/>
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
  return '<figure>'+carton(key==='big')+'<figcaption>'+label+'</figcaption><small>'+(sizes.length?(min===max?min:min+'–'+max)+' шт.':'По запросу')+'</small></figure>'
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
 <div><h3>Заказ коробками</h3><p>${hasBoxes?'Нажмите «Малая коробка» или «Большая коробка» в карточке товара. Каждое нажатие добавит ещё одну коробку.':'Уточните у менеджера, сколько штук в коробке для выбранного товара.'} В одной коробке — один товар и один оттенок.</p></div>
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
