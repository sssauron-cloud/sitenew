import {calculate,money} from './math.mjs'
import {examples} from './partner.mjs'
const $=s=>document.querySelector(s),el=(tag,text,parent)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;parent?.append(n);return n}
const button=(name,fn,parent)=>{let b=el('button',name,parent);b.onclick=fn;return b}
const editor=$('#editor'),out=$('.actions output'),codes=['KZT','USD','RUB']
let d,state,tab=0,query='',filter='',archive=false
async function request(path,data){
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const j=await r.json()
 if(!r.ok)throw Error(j.message)
 return j
}
window.onunhandledrejection=e=>{out.textContent=e.reason.message;$('#login output').textContent=e.reason.message}
async function load(){
 state=await request('state');d=state.draft;$('#login').hidden=true;$('section').hidden=false;draw()
}
$('#login').onsubmit=async e=>{e.preventDefault();await request('login',Object.fromEntries(new FormData(e.target)));await load()}
$('#exit').onclick=async()=>{await request('logout',{});location.reload()}
$('#save').onclick=async()=>{await request('save',d);out.textContent='Черновик сохранён'}
$('#preview').onclick=async()=>{await request('save',d);window.open('/?preview','_blank')}
$('#publish').onclick=async()=>{if(confirm('Опубликовать изменения для всех покупателей?')){await request('publish',d);await load();out.textContent='Опубликовано'}}
function block(title,parent=editor,cls='panel'){let n=el('div',null,parent);n.className=cls;if(title)el('h3',title,n);return n}
const fields=p=>block('',p,'fields')
function field(parent,o,key,label,type='text'){
 const l=el('label',label,parent),select=Array.isArray(type),x=el(select?'select':type==='textarea'?'textarea':'input',null,l)
 if(select)for(let v of type){let opt=el('option',v.name??v,x);opt.value=v.id??v}
 else if(type!=='textarea')x.type=type
 if(type==='checkbox')x.checked=!!o[key];else x.value=o[key]??''
 if(type==='number'){x.min=0;x.step='any'}
 x.oninput=()=>{o[key]=type==='checkbox'?x.checked:type==='number'?x.value===''?null:Number(x.value):x.value;out.textContent='Есть несохранённые изменения'}
 return x
}
const num=(p,o,k,l)=>field(p,o,k,l,'number')
function move(parent,list,item){
 for(let n of [-1,1])button(n<0?'↑':'↓',()=>{let i=list.indexOf(item);if(list[i+n]){list.splice(i,1);list.splice(i+n,0,item);draw()}},parent)
}
async function upload(parent,done,multi=false){
 let f=el('input',null,parent);f.type='file';f.multiple=multi;f.accept='image/png,image/jpeg,image/webp'
 f.onchange=async()=>{
 for(let file of f.files){
 if(file.size>5000000)throw Error('Максимум 5 МБ')
 let img=await createImageBitmap(file),scale=Math.min(1,1600/Math.max(img.width,img.height)),canvas=el('canvas')
 canvas.width=img.width*scale;canvas.height=img.height*scale;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 done((await request('upload',{data:canvas.toDataURL('image/webp',.9).split(',')[1]})).file)
 }
 out.textContent='Фото загружено. Сохраните изменения.'
 }
}
function product(p){
 editor.replaceChildren();window.scrollTo(0,0)
 button('← Все товары',draw,editor)
 let b=block('Товар · '+p.id),f=fields(b)
 for(let [k,l] of Object.entries({title:'Название',sku:'Артикул',shade:'Оттенок'}))field(f,p,k,l)
 num(f,p,'crm','ID Битрикс24');field(f,p,'category','Категория',d.categories)
 field(f,p,'status','Наличие',['Доступен','Нет в наличии','Предзаказ'])
 field(b,p,'desc','Описание','textarea')
 field(b,p,'hidden','В архиве','checkbox')
 f=fields(block('Цены за единицу'))
 for(let c of codes){let prices=p.prices[c]??=[];num(f,prices,0,'Опт '+c);num(f,prices,1,'РРЦ '+c)}
 b=block('Упаковка и коробка · Д × Ш × В (см), вес (кг)')
 el('p','Укажите количество штук товара в каждой упаковке и в целой коробке. Оставьте поле пустым, если такого варианта нет.',b)
 field(b,p,'dim','Изделие')
 for(let [k,label] of [['small','В упаковке'],['big','В коробке']]){f=fields(b);num(f,p,k,label+' · шт.');field(f,p,k+'Dim','Размеры и вес')}
 b=block('Фотографии · первая на обложке');let gallery=fields(b)
 function pictures(){
 gallery.replaceChildren()
 p.photos.forEach((src,i)=>{
 const box=block('',gallery,'tools'),img=el('img',null,box);img.src=src
 function reorder(j){p.photos.splice(j,0,p.photos.splice(i,1)[0]);pictures()}
 box.draggable=true;box.ondragstart=e=>e.dataTransfer.setData('text/plain',i);box.ondragover=e=>e.preventDefault();box.ondrop=e=>{e.preventDefault();const j=Number(e.dataTransfer.getData('text/plain'));if(p.photos[j]){p.photos.splice(i,0,p.photos.splice(j,1)[0]);pictures()}}
 button('Главное',()=>reorder(0),box);button('×',()=>{p.photos.splice(i,1);pictures()},box)
 })
 }
 pictures();upload(b,s=>{p.photos.push(s);pictures()},true)
 button('Копировать товар',()=>add(p),editor)
}
function add(source){
 const id=crypto.randomUUID().slice(0,8),p={title:'Новый товар',status:'Доступен',category:filter||d.categories[0].id,photos:[],prices:{},...structuredClone(source),id,sku:id,crm:null,hidden:false}
 d.products.unshift(p);product(p)
}
function products(){
 const bar=fields(editor),s=el('input',null,bar);s.placeholder='Найти товар';s.value=query
 const cat=field(bar,{filter},'filter','Категория',[{id:'',name:'Все'},...d.categories])
 cat.onchange=()=>{filter=cat.value;list()}
 button(archive?'К каталогу':'Архив',()=>{archive=!archive;list()},bar)
 button('+ Товар',()=>add(),bar)
 let b=block('Опт / РРЦ · нажмите название для редактирования')
 function list(){
 b.querySelector('table')?.remove()
 let table=el('table',null,b),head=el('tr',null,table)
 for(let label of ['Порядок','Товар','Категория','Артикул',...codes.flatMap(c=>[c+' опт',c+' РРЦ']),'Видимость'])el('th',label,head)
 const options=d.categories.map(x=>({id:x.id,name:x.name+(x.hidden?' (скрыта)':'')}))
 for(let p of d.products.filter(p=>!!p.hidden===archive&&(!filter||p.category===filter)&&[p.title,p.shade,p.sku].join(' ').toLowerCase().includes(query.toLowerCase()))){
 let row=el('tr',null,table);move(el('td',null,row),d.products,p)
 button(p.title+' '+p.shade,()=>product(p),el('td',null,row))
 const category=field(el('td',null,row),p,'category','',options)
 category.setAttribute('aria-label','Категория товара '+p.sku)
 category.onchange=()=>{
  p.category=category.value
  out.textContent=p.sku+' → '+category.selectedOptions[0].textContent+' · Изменения не сохранены'
  if(filter&&filter!==p.category)list()
 }
 el('td',p.sku+(p.crm?'':' · Нет ID CRM'),row)
 for(let c of codes)for(let i of [0,1])num(el('td',null,row),p.prices[c]??=[],i,'')
 button(archive?'Вернуть':'Скрыть',()=>{p.hidden=!p.hidden;list()},el('td',null,row))
 }
 }
 s.oninput=()=>{query=s.value;list()};list()
}
function categories(){
 button('+ Категория',()=>{d.categories.push({id:crypto.randomUUID(),name:'Новая категория'});draw()},editor)
 for(let x of d.categories){
 let f=fields(editor);move(f,d.categories,x);field(f,x,'name','Название');field(f,x,'hidden','Скрыть','checkbox')
 button('Удалить',()=>{if(d.products.some(p=>p.category===x.id))return alert('Сначала перенесите товары');d.categories.splice(d.categories.indexOf(x),1);draw()},f)
 }
}
function rules(){
 let b=block('Валюты и закупка')
 field(b,d,'manager','WhatsApp менеджера','tel')
 const appearance=el('details',null,b)
 el('summary','Оформление витрины',appearance)
 field(appearance,d,'accent','Цвет кнопок','color')
 for(let k of ['logo','banner']){let panel=block(k==='logo'?'Логотип':'Баннер',appearance),i=el('img',null,panel);i.src=d[k];upload(panel,s=>i.src=d[k]=s)}
 field(b,d,'currency','По умолчанию',codes)
 d.reorderMinimum??={KZT:150000}
 for(let c of codes){let f=fields(b),check=field(f,{on:d.currencies.includes(c)},'on',c,'checkbox');check.onchange=()=>d.currencies=codes.filter(x=>x===c?check.checked:d.currencies.includes(x));num(f,d.minimum,c,'Первая закупка от');num(f,d.reorderMinimum,c,'Повторная закупка от');num(f,d.coef,c,'Коэффициент k')}
 field(b,d,'strict','Запретить заявки ниже минимума','checkbox')
 const testers=block('Тестеры по каждой позиции')
 el('p','Каждый оттенок считается отдельно. Ноль отключает тестеры.',testers)
 let f=fields(testers);num(f,d,'tester','Первая закупка · тестеров на позицию при достижении минимума');num(f,d,'reorderTester','Повторная · 1 тестер за каждые N шт.')
}
function marketing(){
 const model={levels:d.levels||[],specials:d.specials||[],marketingText:d.marketingText||{}}
 examples(model)
 const area=block('',editor,'marketing')
 function update(){
  Object.assign(d,model)
  out.textContent='Есть несохранённые изменения'
 }
 area.addEventListener('input',update)
 const top=block('Маркетинговая поддержка',area)
 if(!state.live.levels.length&&!state.live.specials?.length)
  el('p','Карточки заполнены примерами. При первой правке все пять карточек попадут в черновик. Перед публикацией проверьте пороги и скройте лишние предложения.',top)
 const copy=model.marketingText
 function caption(parent,key,title,value){
  copy[key]??=value
  field(parent,copy,key,title).placeholder=value
 }
 caption(top,'title','Заголовок раздела','Маркетинговая поддержка')
 const details=el('details',null,top)
 el('summary','Подписи карточек и прогресса',details)
 const labels=fields(details)
 for(const args of [['package','Перед номером','Пакет'],['current','Текущий уровень','Ваш пакет'],['from','Перед порогом','От'],['more','Перед недостающей суммой','Ещё'],['reached','При достижении порога','Порог достигнут']])caption(labels,...args)
 caption(details,'remaining','Перед суммой до следующего уровня · {пакет} заменится названием','До пакета «{пакет}» осталось')
 el('p','Карточки показываются по возрастанию порога. Пустое поле валюты скрывает карточку для этой валюты.',top)
 for(const key of ['levels','specials']){
  const tier=key==='levels',list=model[key]
  el('h3',tier?'Пакеты поддержки':'Предложения за крупный заказ',area)
  const grid=block('',area,'marketing-grid')
  list.forEach((item,i)=>{
   const card=block((tier?'Пакет ':'Предложение ')+(i+1),grid)
   field(card,item,'name','Название')
   field(card,item,'bonus',tier?'Преимущества · по одному в строке':'Описание','textarea')
   const prices=fields(card)
   for(const c of codes)num(prices,item,c,'От · '+c)
   field(card,item,'hidden','Скрыть карточку','checkbox')
  })
  button(tier?'+ Пакет поддержки':'+ Предложение',()=>{list.push({name:tier?'Новый пакет':'Новое предложение',bonus:''});update();draw()},area)
 }
}
function formulas(){
 const b=block('Расчёт по порядку')
 el('p','В позиции q — количество, w — опт, r — РРЦ. Для заказа sum — сумма стоимостей, retail — сумма продаж, count — штук, testers — тестеров. k — коэффициент валюты. Доступны предыдущие итоги, + − * / %, round(x), if(q>=20,1,0).',b)
 for(let [k,l] of Object.entries({cost:'Стоимость позиции',sales:'Продажи позиции',discount:'Скидка',total:'К оплате',revenue:'Выручка',profit:'Прибыль'}))field(b,d.formula,k,l+' · '+k)
 const test={q:20,w:2000,r:4000,c:'KZT'},t=fields(block('Проверка формул'))
 for(let k of ['q','w','r'])num(t,test,k,k)
 field(t,test,'c','Валюта',codes)
 let result=el('pre',null,editor)
 button('Сравнить',()=>{result.textContent='';for(let config of [state.live,d]){
 const p={id:'test',prices:{[test.c]:[test.w,test.r]},category:'test'}
 const a=calculate({...config,products:[p],categories:[{id:'test'}]},{test:test.q},test.c)
 result.textContent+=(config===d?'Черновик':'Опубликовано')+' · оплата / выручка / прибыль\n'+[a.total,a.revenue,a.profit].map(n=>money(n,test.c)).join(' / ')+'\n'
 }},editor)
}
function crm(){
 const b=block('Портал · '+(state.portal||'задайте BITRIX_WEBHOOK на сервере')),config=state.crm
 field(b,config,'enabled','Включить передачу','checkbox')
 for(let [k,l] of [['kz','Казахстан'],['cis','СНГ'],['other','Другие страны']]){
 let f=fields(b),r=config[k]??={}
 for(let [key,label] of [['category','ID воронки'],['stage','Стадия'],['owner','ID ответственного']])field(f,r,key,l+' · '+label)
 }
 button('Сохранить подключение',async()=>{await request('crm',config);out.textContent='Настройки CRM сохранены'},b)
 button('Проверить связь',async()=>{await request('test',{});out.textContent='Связь установлена'},b)
 for(let o of state.orders){
 const panel=block(o.date+' · '+o.uid+' · Попыток '+o.attempts)
 el('p',o.success?'Сделка '+o.deal:o.error||'В обработке',panel)
 let details=el('details',null,panel);el('summary','Состав заявки',details);el('pre',o.text,details)
 if(!o.success)button('Повторить',async()=>{try{await request('retry',{uid:o.uid})}finally{state=await request('state');draw()}},panel)
 }
}
function history(){
 el('p','Предыдущие версии перед публикацией',editor)
 for(let h of state.history){
 let b=block(h.date+' · '+h.author);el('pre',JSON.stringify(h.formula,null,2),b)
 button('Восстановить в черновик',async()=>{if(confirm('Заменить черновик?')){await request('restore',h);await load();out.textContent='Восстановлено'}},b)
 }
}
function draw(){
 $('nav').replaceChildren();editor.replaceChildren()
 const tabs=[['Товары и цены',products],['Категории',categories],['Маркетинг',marketing],['Условия',rules],['Формулы',formulas],['Битрикс24 · '+state.orders.filter(o=>!o.success).length,crm],['История',history]]
 tabs.forEach(([label],i)=>button(label,()=>{tab=i;draw()},$('nav')).className=i===tab?'active':'')
 tabs[tab][1]()
}
load().catch(()=>$('#login').hidden=false)
