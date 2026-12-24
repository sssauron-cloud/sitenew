import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {calculate,available,summary} from './public/math.mjs'
import {sync,api} from './crm.mjs'
const db=new DatabaseSync(process.env.DB||'store.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS data (key TEXT PRIMARY KEY,value TEXT)')
const get=k=>JSON.parse(db.prepare('SELECT value FROM data WHERE key=?').get(k)?.value||'null')
const put=(k,v)=>db.prepare('INSERT OR REPLACE INTO data VALUES(?,?)').run(k,JSON.stringify(v))
const token=()=>randomBytes(24).toString('hex')
if(!get('password')){
 const salt=token(),pass=process.env.ADMIN_PASSWORD||token()
 if(!process.env.ADMIN_PASSWORD)fs.writeFileSync('admin-password.txt',pass,{mode:0o600,flag:'wx'})
 put('password',{salt,hash:scryptSync(pass,salt,64).toString('hex')})
}
if(!get('live'))put('live',{...JSON.parse(fs.readFileSync('seed.json')),version:Date.now()})
const sessions=new Map(),fails=new Map(),busy=new Set()
const orders=()=>db.prepare("SELECT value FROM data WHERE key LIKE 'order:%' ORDER BY rowid DESC").all().map(r=>JSON.parse(r.value))
function validate(d){
 if(!d.currencies.includes(d.currency)||!d.currencies.length)throw Error('Проверьте валюту по умолчанию')
 if(new Set(d.products.map(p=>p.sku)).size!==d.products.length)throw Error('Артикулы должны быть уникальными')
 for(const p of d.products){
  if(!p.title.trim()||!p.sku.trim()||!d.categories.some(x=>x.id===p.category))throw Error('Проверьте товар '+p.id)
  for(const k of ['big','small'])if(p[k]!=null&&(!Number.isInteger(p[k])||p[k]<0))throw Error('Проверьте упаковку')
 }
 for(let c of d.currencies){
  let fake={...d.products[0],id:'example',hidden:false,status:'Доступен',category:'test',prices:{[c]:[2000,4000]}}
  for(let q of [1,20,100])for(const kind of ['first','repeat'])calculate({...d,products:[fake],categories:[{id:'test'}]},{example:q},c,kind)
  for(let p of d.products)if(available(p,c))calculate(d,{[p.id]:1},c)
 }
}
async function send(o,res){
 if(o.success)return res({message:'Заявка № '+o.uid+' передана в Битрикс24'})
 if(busy.size)return res({message:'Идёт передача. Повторите через несколько секунд.'},429)
 busy.add(o.uid);o.attempts++;put('order:'+o.uid,o)
 try{
  o.deal=await sync(o,get('crm')||{});o.success=true;o.error=''
  res({message:'Заявка № '+o.uid+' передана в Битрикс24'})
 }catch(e){o.error=e.message;res({message:'Заявка № '+o.uid+' сохранена, но не передана в CRM. Свяжитесь с менеджером через WhatsApp.'},503)}
 finally{put('order:'+o.uid,o);busy.delete(o.uid)}
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'}
http.createServer(async(req,r)=>{
 const res=(body,status=200)=>{r.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});r.end(JSON.stringify(body))}
 r.setHeader('Cache-Control','no-store');r.setHeader('X-Content-Type-Options','nosniff')
 r.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'")
 try{
 const url=new URL(req.url,'http://localhost').pathname
 if(!url.startsWith('/api/')){
 let file=url==='/'?'index.html':url==='/admin'?'admin.html':url.slice(1)
 if(!/^[\w./-]+$/.test(file)||file.includes('..')||!types[path.extname(file)]||!fs.existsSync('public/'+file))return res({},404)
 r.setHeader('Content-Type',types[path.extname(file)]);return fs.createReadStream('public/'+file).pipe(r)
 }
 const live=get('live'),post=req.method==='POST',ip=req.socket.remoteAddress
 if(url==='/api/catalog')return res({...live,products:live.products.filter(p=>!p.hidden)})
 let b={}
 if(post){
 if(req.headers['content-type']!=='application/json'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return res({},403)
 let chunks=[],size=0
 for await(const chunk of req){size+=chunk.length;if(size>(url==='/api/upload'?8000000:2000000))return res({},413);chunks.push(chunk)}
 b=JSON.parse(Buffer.concat(chunks))
 }
 if(post&&url==='/api/login'){
 const pw=get('password'),now=Date.now(),list=(fails.get(ip)||[]).filter(t=>now-t<60000)
 if(list.length>=6)return res({message:'Повторите через минуту'},429)
 if(b.login!=='admin'||!timingSafeEqual(scryptSync(String(b.password),pw.salt,64),Buffer.from(pw.hash,'hex'))){fails.set(ip,[...list,now]);return res({message:'Проверьте логин и пароль'},401)}
 const sid=token();sessions.set(sid,now+28800000);r.setHeader('Set-Cookie','sid='+sid+'; HttpOnly; SameSite=Strict; Path=/'+(process.env.HTTPS?'; Secure':''));return res({})
 }
 if(post&&url==='/api/order'){
 const {person:p,uid,cart,c}=b
 if(!/^[a-f0-9-]{36}$/.test(uid)||!live.currencies.includes(c))throw Error('Проверьте заявку')
 if(b.version!==live.version)return res({message:'Прайс изменён'},409)
 if(['name','shop','country','city','phone'].some(k=>typeof p[k]!=='string'||!p[k].trim())||Object.values(p).some(v=>typeof v!=='string'||v.length>500))throw Error('Заполните контактные данные')
 p.phone=p.phone.replace(/[ ()-]/g,'')
 if(!/^\+?\d{10,15}$/.test(p.phone))throw Error('Введите телефон с кодом страны')
 p.phone='+'+p.phone.replace(/^\+/,'').replace(/^8(?=\d{10}$)/,'7')
 const a=calculate(live,cart,c,b.kind),k=calculate(live,cart,'KZT',b.kind)
 if(!a.count||a.bad.length||k.bad.length||live.strict&&a.total<a.rule.minimum)throw Error('Проверьте товары, минимум и наличие цен в KZT')
 const prior=get('order:'+uid)
 const o=prior||{uid,person:p,date:new Date(),attempts:0,total:+k.total.toFixed(2),text:summary(live,a,c,p)+'\n\nCRM · KZT\n'+summary(live,{...k,testers:a.testers,level:a.level,extras:a.extras},'KZT',{}),skus:k.lines.map(l=>l.p.sku),rows:k.lines.map(l=>({PRODUCT_ID:l.p.crm,PRODUCT_NAME:l.p.title+' '+l.p.shade,QUANTITY:l.q,PRICE:+(l.cost/l.q).toFixed(2)}))}
 return await send(o,res)
 }
 const sid=req.headers.cookie?.match(/(?:^|; )sid=([a-f0-9]+)/)?.[1]
 if(!(sessions.get(sid)>Date.now()))return res({message:'Войдите в панель'},401)
 if(url==='/api/preview')return res(get('draft')||live)
 if(url==='/api/state')return res({draft:get('draft')||live,live,crm:get('crm')||{},orders:orders(),history:get('history')||[],portal:process.env.BITRIX_WEBHOOK?new URL(process.env.BITRIX_WEBHOOK).hostname:''})
 if(!post)return res({},405)
 if(url==='/api/logout')sessions.delete(sid)
 else if(url==='/api/test')await api('crm.dealcategory.list')
 else if(url==='/api/retry'){
 let o=get('order:'+b.uid);if(!o?.rows)throw Error('Нет заказа')
 for(const [i,row] of o.rows.entries())if(!row.PRODUCT_ID)row.PRODUCT_ID=live.products.find(x=>o.skus?x.sku===o.skus[i]:row.PRODUCT_NAME.startsWith(x.sku+' '))?.crm
 return await send(o,res)
 }
 else if(url==='/api/upload'){
 let buf=Buffer.from(b.data,'base64'),type=buf.toString('hex',0,3)==='ffd8ff'?'jpg':buf.toString('hex',0,8)==='89504e470d0a1a0a'?'png':buf.toString('ascii',0,4)==='RIFF'&&buf.toString('ascii',8,12)==='WEBP'?'webp':''
 if(!type||buf.length>5000000)throw Error('Нужен JPG, PNG или WebP до 5 МБ')
 let file='images/'+token()+'.'+type;fs.writeFileSync('public/'+file,buf);return res({file})
 }
 else if(url==='/api/crm')put('crm',b)
 else if(['/api/save','/api/publish'].includes(url)){
 validate(b);b.version=Date.now();put('draft',b)
 if(url.endsWith('publish')){
 put('backup:'+live.version,live);put('history',[{date:new Date(),author:'admin',version:live.version,formula:live.formula},...(get('history')||[])])
 put('live',b)
 }
 }else if(url==='/api/restore') {const backup=get('backup:'+b.version);if(!backup)throw Error('Нет копии');put('draft',backup)}
 else return res({},404)
 res({message:'Готово'})
 }catch(e){res({message:e.message},400)}
}).listen(+process.env.PORT||3080,process.env.HOST||'127.0.0.1',()=>console.log('Sen Sulu http://127.0.0.1:3080'))

