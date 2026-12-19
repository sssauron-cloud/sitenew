import {calculate,money,summary,available} from './math.mjs'
import {partner,examples} from './partner.mjs'
const $=s=>document.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const demo=location.search==='?demo',preview=location.search==='?preview',key=demo?'demoCart':preview?'previewCart':'senCart',saved=JSON.parse(localStorage.getItem(key)||'{}')
let d=await (await fetch(preview?'/api/preview':'/api/catalog')).json(),cart=saved.cart||{},c=d.currencies.includes(saved.c)?saved.c:d.currency,cat='',a,uid=saved.uid||crypto.randomUUID(),changed=saved.version&&saved.version!==d.version
const m=n=>money(n,c),popup=$('#popup'),order=$('#order'),form=$('form'),aside=$('aside'),grid=$('#grid')
function modal(content){
 popup.innerHTML='<button class="close">×</button>'+content
 popup.querySelector('button').onclick=()=>popup.close()
 popup.showModal()
}
function setup(){
 if(demo)examples(d)
 document.body.style.setProperty('--accent',d.accent)
 $('#logo').src=d.logo
 $('.poster').style.backgroundImage='url("'+d.banner+'")'
 $('h1').textContent=d.title
 $('#intro').textContent=d.intro
 $('#conditions').onclick=()=>modal('<h2>Условия закупки</h2><p>'+esc(d.terms)+'</p>'+d.levels.filter(l=>!l.hidden&&l[c]!=null).map(l=>'<p>'+esc(l.name)+' · '+m(l[c])+'<br>'+esc(l.bonus)+'</p>').join(''))
 categories();render()
}
function categories(){
 $('nav').innerHTML=[{id:'',name:'Все товары'},...d.categories.filter(x=>!x.hidden&&d.products.some(p=>!p.hidden&&p.category===x.id))].map(x=>'<button class="'+(cat===x.id?'active':'')+'" data-id="'+esc(x.id)+'">'+esc(x.name)+'</button>').join('')
}
$('nav').onclick=e=>{if(e.target.tagName==='BUTTON'){cat=e.target.dataset.id;categories();render()}}
$('#scroll').onclick=()=>{const n=$('nav');n.scrollTo({left:n.scrollLeft+n.clientWidth>=n.scrollWidth-2?0:n.scrollLeft+n.clientWidth*.7,behavior:'smooth'})}
$('#search').oninput=render
function card(p){
 const el=document.createElement('article'),ok=available(p,c),q=cart[p.id]||0
 el.dataset.id=p.id
 el.innerHTML='<div class="photo"><button aria-label="Подробнее"><svg viewBox="0 0 24 24"><path d="M5 10V5h5m4 0h5v5m0 4v5h-5m-4 0H5v-5"/></svg></button></div><div class="meta"><span>'+esc(d.categories.find(x=>x.id===p.category).name)+'</span><span>'+esc(p.sku)+'</span></div><h3>'+esc(p.title)+'</h3><p class="muted">'+esc([p.shade,p.status==='Предзаказ'?p.status:''].filter(Boolean).join(' · '))+'</p>'+(ok?'<div class="row price"><b>'+m(p.prices[c][0])+'</b><small>РРЦ '+m(p.prices[c][1])+'</small></div><div class="step"><button aria-label="Уменьшить">−</button><input aria-label="Количество" inputmode="numeric" value="'+q+'"><button aria-label="Добавить">+</button></div>':'<p class="warning">'+(p.status==='Нет в наличии'?p.status:'Цена не задана')+'</p>')
 const photo=el.firstChild,img=new Image();img.alt=p.title;img.loading='lazy';photo.prepend(img)
 let i=0,start
 if(p.photos.length)img.src=p.photos[0];else {img.remove();photo.append(Object.assign(document.createElement('span'),{className:'muted',textContent:'Фото ожидается'}))}
 photo.onclick=()=>modal((p.photos.length?'<img src="'+esc(p.photos[i])+'">':'')+'<h2>'+esc(p.title)+'</h2><p>'+esc(p.shade)+' · '+esc(p.sku)+'</p><p>'+esc(p.desc)+'</p>')
 if(p.photos.length>1){
  const move=n=>{i=(i+n+p.photos.length)%p.photos.length;img.src=p.photos[i];photo.lastChild.textContent=(i+1)+' / '+p.photos.length}
  for(let n of [-1,1]){let b=document.createElement('button');b.className=n<0?'prev':'next';b.textContent=n<0?'‹':'›';b.onclick=e=>{e.stopPropagation();move(n)};photo.append(b)}
  photo.append(document.createElement('small'));move(0)
  photo.ontouchstart=e=>start=e.touches[0].clientX
  photo.ontouchend=e=>{let dx=start-e.changedTouches[0].clientX;if(Math.abs(dx)>35)move(dx<0?1:-1)}
 }
 if(ok){
  const input=el.querySelector('input')
  function set(n){if(n<0||n>999999)return
   if(n)cart[p.id]=n;else delete cart[p.id]
   input.value=n;uid=crypto.randomUUID();total()
  }
  input.oninput=()=>{if(input.value===''){set(0);input.value=''}else if(/^\d{1,6}$/.test(input.value))set(+input.value);else input.value=cart[p.id]||0}
  input.onfocus=()=>input.select();input.onblur=()=>input.value=cart[p.id]||0
  el.querySelectorAll('.step button').forEach((b,j)=>b.onclick=()=>set((cart[p.id]||0)+(j?1:-1)))
  if(p.small||p.big){
   const packs=document.createElement('div')
   packs.className='pack-buttons'
   for(const k of ['small','big'])if(p[k]){
    const b=document.createElement('button'),label=k==='small'?'малая':'большая'
    b.className='pack-add'
    b.setAttribute('aria-label','Добавить коробку ('+label+') · '+p[k]+' шт.')
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20"><path fill="#e5c59f" d="M1 5 10 1l9 4-9 5z"/><path fill="#c99d78" d="M1 5l9 5v9l-9-5z"/><path fill="#aa7f60" d="M19 5l-9 5v9l9-5z"/><path fill="#fff1dc" d="M5 3l2-1 9 5-2 1z"/></svg>'
    b.append('+ '+label+' · '+p[k]+' шт')
    b.onclick=()=>set((cart[p.id]||0)+p[k])
    packs.append(b)
   }
   el.append(packs)
  }
  if(p.small||p.big||p.dim)el.insertAdjacentHTML('beforeend','<details><summary>Упаковка</summary>'+esc([p.dim,p.small&&('Малая · '+p.small+' шт. '+(p.smallDim||'')),p.big&&('Большая · '+p.big+' шт. '+(p.bigDim||''))].filter(Boolean).join(' / '))+'</details>')
 }
 el.append(Object.assign(document.createElement('div'),{className:'extra'}))
 return el
}
function render(){
 $('#currency').innerHTML=d.currencies.map(x=>'<button class="'+(c===x?'active':'')+'">'+x+'</button>').join('')
 const query=$('#search').value.trim().toLowerCase()
 const list=d.products.filter(p=>!p.hidden&&d.categories.some(x=>!x.hidden&&p.category===x.id)&&(!cat||cat===p.category)&&[p.title,p.sku,p.shade,p.id,p.crm].join(' ').toLowerCase().includes(query))
 $('#found').textContent=list.length
 grid.replaceChildren(...list.map(card))
 if(!list.length)grid.innerHTML='<div class="empty">Ничего не найдено. Измените запрос или категорию.</div>'
 total()
}
$('#currency').onclick=e=>{if(e.target.tagName==='BUTTON'){c=e.target.textContent;uid=crypto.randomUUID();render()}}
function total(){
 localStorage.setItem(key,JSON.stringify({cart,c,uid,version:d.version}))
 try{a=calculate(d,cart,c)}catch(e){a=null;aside.innerHTML='<div class="warning">'+esc(e.message)+'</div>';return}
 partner(d,a,c,esc,demo)
 document.querySelectorAll('article').forEach(el=>{
  let l=a.lines.find(x=>x.p.id===el.dataset.id)
  el.classList.toggle('selected',!!cart[el.dataset.id])
  el.lastChild.textContent=l?m(l.cost)+' · Прибыль '+m(l.sales-l.cost)+' · '+l.pack:cart[el.dataset.id]?'Выбрано '+cart[el.dataset.id]+' шт.':''
 })
 $('#bag b').textContent=Object.values(cart).reduce((x,y)=>x+y,0)
 let target=a.next?.[c]||(!a.level&&d.recommend[c]),low=a.total<d.minimum[c]
 const row=(x,y,cl='')=>'<div class="row '+cl+'"><span>'+x+'</span><b>'+y+'</b></div>'
 aside.innerHTML='<button class="mobile row"><b>Мой заказ · '+$('#bag b').textContent+' шт.</b><b>'+(a.bad.length?'Проверьте цены':m(a.total))+' '+(aside.classList.contains('open')?'⌄':'⌃')+'</b></button><div class="inside"><div class="row"><h2>Мой заказ</h2><small>'+a.count+' шт.</small></div><hr><div class="bill">'+row('К оплате · '+c,'<span class="amount">'+m(a.total)+'</span>')+row('Выручка по РРЦ',m(a.revenue))+row('Валовая прибыль',m(a.profit),'profit')+(a.discount?row('Скидка',m(a.discount)):'')+'</div><div class="support"><svg viewBox="0 0 24 24"><path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C1 8 7-4 12 8c5-12 11 0 0 0"/></svg><b>'+esc(a.level?.name||'Поддержка партнёров')+'</b>'+(a.level?'<p>'+esc(a.level.bonus)+'</p>':'')+(target?'<progress max="'+target+'" value="'+a.total+'"></progress>'+(a.next?'До пакета «'+esc(a.next.name)+'» ещё '+m(target-a.total):'Рекомендуем первую закупку от '+m(target)):'')+(d.tester?'<p>Тестеры в подарок · '+a.testers+'</p>':'')+'</div><small>Предварительный расчёт без доставки, налогов и расходов магазина.</small><hr>'+(changed?'<p class="warning">Прайс или условия обновлены. Проверьте расчёт.</p>':'')+(low?'<p>Минимум '+m(d.minimum[c])+'</p>':'')+a.bad.map(id=>'<p class="warning">'+esc(id)+' · Недоступно в '+c+' <button data-remove="'+esc(id)+'">Удалить ×</button></p>').join('')+'<button class="primary" '+(!a.count||a.bad.length||low&&d.strict?'disabled':'')+'>'+esc(d.button)+' →</button><button class="reset">Сбросить заказ</button></div>'
 $('.mobile').onclick=()=>{aside.classList.toggle('open');total()}
 $('.reset').onclick=()=>{if(confirm('Очистить заказ?')){cart={};uid=crypto.randomUUID();form.reset();render();localStorage.removeItem(key)}}
 aside.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{delete cart[b.dataset.remove];uid=crypto.randomUUID();render()})
 $('.primary').onclick=()=>{$('#status').textContent='';$('#review').textContent=summary(d,a,c,{});order.showModal()}
}
$('#bag').onclick=()=>{if(aside.querySelector('.primary:enabled'))$('.primary').click();else{aside.classList.add('open');total();if(innerWidth>900)aside.scrollIntoView({block:'center'})}}
$('.close').onclick=()=>order.close()
const person=()=>Object.fromEntries(new FormData(form)),message=()=>summary(d,a,c,person())
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(message());$('#status').textContent='Заказ скопирован'}catch{$('#review').textContent=message();$('#status').textContent='Выделите и скопируйте текст вручную'}}
$('#wa').onclick=()=>{if(d.manager)window.open('https://wa.me/'+d.manager.replace(/\D/g,'')+'?text='+encodeURIComponent(message()),'_blank','noopener');else $('#status').textContent='Менеджер не задан'}
import {orderImage} from './order-image.mjs'
$('#png').onclick=async()=>{
 const button=$('#png')
 button.disabled=true
 try{
  const canvas=await orderImage(a,c,$("#logo"))
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error()
  const link=document.createElement('a')
  link.download='Sen-Sulu.png'
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  $('#status').textContent='PNG готов к сохранению'
 }catch{$('#status').textContent='Не удалось создать PNG. Попробуйте ещё раз.'}
 finally{button.disabled=false}
}
form.oninput=()=>uid=crypto.randomUUID()
form.onsubmit=async e=>{
 e.preventDefault();if(preview||demo)return
 const b=form.querySelector('button');b.disabled=true
 try{
 let r=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({uid,cart,c,person:person(),version:d.version})})
 let res=await r.json();$('#status').textContent=res.message
 if(r.ok){cart={};localStorage.removeItem(key);order.close();form.reset();uid=crypto.randomUUID();render();modal('<h2>Заявка отправлена</h2><p>'+esc(res.message)+'</p>')}
 else if(r.status===409){order.close();await refresh()}
 }catch{$('#status').textContent='Нет связи. Повторите отправку.'}finally{b.disabled=false}
}
async function refresh(){
 if(preview||demo||order.open)return
 const next=await (await fetch('/api/catalog')).json()
 if(next.version!==d.version){d=next;cat='';changed=true;uid=crypto.randomUUID();if(!d.currencies.includes(c))c=d.currency;setup()}
}
document.addEventListener('pointerdown',e=>{if(aside.classList.contains('open')&&!aside.contains(e.target)&&!order.open){aside.classList.remove('open');total()}})
if(demo){
 form.hidden=true;form.style.display='none';$('.exports').style.display='none'
 d.button='Проверить пример'
}
setup();setInterval(()=>refresh().catch(()=>{}),30000)
