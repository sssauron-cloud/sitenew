import {money,receiptLines} from './math.mjs'

export async function orderImage(order,currency,logo){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 const ink='#3d3132',blush='#f8edeb',muted='#756965'
 const nameFont='600 32px "Segoe UI", Arial',shadeFont='27px "Segoe UI", Arial'
 const price=value=>money(value,currency)
 function wrap(text,font){
  ctx.font=font
  const lines=[]
  let line=''
  for(const word of text.trim().split(/\s+/)){
   if(line&&ctx.measureText(line+' '+word).width>548){lines.push(line);line=''}
   if(line)line+=' '
   for(const char of word){
    if(ctx.measureText(line+char).width>548){lines.push(line);line=''}
    line+=char
   }
  }
  if(line)lines.push(line)
  return lines
 }
 const rows=receiptLines(order).map(({p,q,cost,title:name,gift})=>{
  const title=wrap(name,nameFont),shade=wrap(p.shade||'',shadeFont)

  const height=36+title.length*42+shade.length*36
  return {title,shade,height,q,cost,gift}
 })
 const end=268+rows.reduce((sum,r)=>sum+r.height,0)
 const gifts=[order.level,...(order.extras||[])].filter(Boolean)
  .flatMap(l=>(l.bonus||'').split('\n')).filter(Boolean)
 const height=end+286+(gifts.length?105+gifts.length*43:0)
 const scale=Math.min(1,15000/height,Math.sqrt(15500000/(1080*height)))
 canvas.width=Math.ceil(1080*scale)
 canvas.height=Math.ceil(height*scale)
 ctx.scale(scale,scale)
 function text(value,x,y,font,color=ink,align='left',width=950){
  ctx.fillStyle=color;ctx.font=font;ctx.textAlign=align;ctx.textBaseline='middle'
  ctx.fillText(value,x,y,width)
 }
 function box(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(x,y,w,h)
 }
 const font=(size,weight=600)=>weight+' '+size+'px "Segoe UI", Arial'
 const date=new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric'})
 box(0,0,1080,height,'#fdfaf7')
 box(0,0,1080,180,blush)
 try{
  await logo.decode()
  const ratio=Math.min(198/logo.naturalWidth,92/logo.naturalHeight)
  const w=logo.naturalWidth*ratio,h=logo.naturalHeight*ratio
  ctx.drawImage(logo,60+(198-w)/2,90-h/2,w,h)
 }catch{text('Sen Sulu',60,90,'45px Georgia')}
 box(298,55,2,70,'#dac6be')
 text('Заказ партнёра',340,90,'44px Georgia',ink)
 text(date,1020,90,font(28,400),muted,'right')
 const label=font(26,700)
 text('Товар',60,233,label,muted)
 text('Шт.',736,233,label,muted,'right')
 text('Сумма',1020,233,label,muted,'right')
 box(60,265,960,2,'#e9dfdb')
 let y=268
 for(const row of rows){
  if(row.gift)box(38,y,1004,row.height,'#f8eee9')
  let top=y+38
  for(const line of row.title){text(line,60,top,nameFont);top+=42}
  for(const line of row.shade){text(line,60,top,shadeFont,muted);top+=36}
  text(row.q,736,y+38,font(32),ink,'right',110)
  text(price(row.cost),1020,y+38,font(32,700),ink,'right',257)
  y+=row.height
 }
 box(60,end,960,2,'#e9dfdb')
 const bold=font(34,800)
 text('Оплачиваемые товары',60,end+48,bold,ink)
 text(order.count,736,end+48,bold,ink,'right',120)
 text(price(order.total),1020,end+48,bold,ink,'right',257)
 box(0,end+100,1080,186,blush)
 text('К оплате',60,end+148,font(29),muted)
 if(order.testers)text('Тестеры · '+order.testers+' шт.',1020,end+148,font(27),muted,'right')
 text(price(order.total),58,end+206,font(68,600),ink,'left',952)
 if(gifts.length){
  text('Подарки к заказу',60,end+338,font(31,700),ink)
  gifts.forEach((line,i)=>text(line,60,end+389+i*43,font(28,400),muted))
 }
 return canvas
}
