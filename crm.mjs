export function route(country){
 const s=country.trim().toLowerCase()
 if(['казахстан','казакстан','қазақстан','казахстан республика','республика казахстан','рк','kz','kazakhstan'].includes(s))return 'kz'
 return ['россия','рф','российская федерация','кыргызстан','киргизия','узбекистан','таджикистан','армения','азербайджан','беларусь','белоруссия','молдова','туркменистан'].includes(s)?'cis':'other'
}
export async function api(method,params={}){
 const base=process.env.BITRIX_WEBHOOK
 if(!base?.startsWith('https://'))throw Error('Не настроен HTTPS вебхук Битрикс24')
 let response=await fetch(base.replace(/\/$/,'')+'/'+method+'.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params),signal:AbortSignal.timeout(15000),redirect:'error'})
 const body=await response.json()
 if(!response.ok||body.error||body.result==null)throw Error('Битрикс24 · '+method+' · '+(body.error||response.status))
 return body.result
}
export async function sync(o,config,call=api){
 const p=o.person,group=route(p.country),pipeline=config[group]
 if(!config.enabled||!pipeline?.category||!pipeline.stage||!pipeline.owner)throw Error('Проверьте настройки воронки '+group)
 if(o.rows.some(r=>!r.PRODUCT_ID))throw Error('Укажите ID товаров CRM')
 const existing=await call('crm.deal.list',{filter:{'=ORIGIN_ID':o.uid,'=ORIGINATOR_ID':'SENSULU_B2B'},select:['ID']})
 let id=o.deal||existing[0]?.ID
 if(!id){
  const dup=await call('crm.duplicate.findbycomm',{type:'PHONE',values:[p.phone]})
  const fields={PHONE:[{VALUE:p.phone,VALUE_TYPE:'WORK'}],ASSIGNED_BY_ID:pipeline.owner}
  const company=dup.COMPANY?.[0]||await call('crm.company.add',{fields:{...fields,TITLE:p.shop,ADDRESS_CITY:p.city,ADDRESS_COUNTRY:p.country}})
  const contact=dup.CONTACT?.[0]||await call('crm.contact.add',{fields:{...fields,NAME:p.name,COMPANY_ID:company}})
  id=await call('crm.deal.add',{fields:{TITLE:'Sen Sulu B2B '+o.uid+' · '+p.shop,ORIGIN_ID:o.uid,ORIGINATOR_ID:'SENSULU_B2B',CATEGORY_ID:pipeline.category,STAGE_ID:pipeline.stage,ASSIGNED_BY_ID:pipeline.owner,CONTACT_ID:contact,COMPANY_ID:company,CURRENCY_ID:'KZT',OPPORTUNITY:o.total,IS_MANUAL_OPPORTUNITY:'Y',COMMENTS:o.text}})
  o.deal=id
 }
 if(!await call('crm.deal.productrows.set',{id,rows:o.rows}))throw Error('Товары не переданы')
 return id
}
