import {money} from './math.mjs'

export async function orderImage(order,currency){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 const ink='#302027',wine='#500f29',muted='#806c73'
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
 const rows=order.lines.map(({p,q,cost})=>{
  const title=wrap(p.title,nameFont),shade=wrap(p.shade||'',shadeFont)
  const height=36+title.length*42+shade.length*36
  return {title,shade,height,q,cost}
 })
 const end=268+rows.reduce((sum,r)=>sum+r.height,0)
 const height=end+286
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
 box(0,0,1080,height,'#fcf8f5')
 box(0,0,1080,180,wine)
 text('Sen Sulu',60,67,font(51,800),'#f7d99c')
 text('Заказ партнёра',60,120,font(29,400),'#f9e8e0')
 text(date,1020,72,font(29),'#f8e3d4','right')
 const label=font(26,700)
 text('Товар',60,233,label,muted)
 text('Шт.',736,233,label,muted,'right')
 text('Сумма',1020,233,label,muted,'right')
 box(60,265,960,2,'#e3d9d6')
 let y=268
 for(const row of rows){
  let top=y+38
  for(const line of row.title){text(line,60,top,nameFont);top+=42}
  for(const line of row.shade){text(line,60,top,shadeFont,muted);top+=36}
  text(row.q,736,y+38,font(32),ink,'right',110)
  text(price(row.cost),1020,y+38,font(32,700),ink,'right',257)
  y+=row.height
 }
 box(60,end,960,2,'#e3d9d6')
 const bold=font(34,800)
 text('Итого',60,end+48,bold,wine)
 text(order.count,736,end+48,bold,wine,'right',120)
 text(price(order.total),1020,end+48,bold,wine,'right',257)
 text('К оплате',60,end+142,font(31),muted)
 text(price(order.total),58,end+206,font(76,800),wine,'left',952)
 return canvas
}
