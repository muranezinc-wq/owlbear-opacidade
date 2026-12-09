import O,{buildImageUpload} from 'https://esm.sh/@owlbear-rodeo/sdk@3.1.0?bundle'
import {state,change,channel,key,levels,matchBatch} from './core.mjs?v=11'

async function copies(original,values){
 if(!/^image\/(png|jpeg|webp)$/i.test(original.mime))throw Error('Use PNG, JPEG ou WebP estático.')
 const r=await fetch(original.url)
 if(!r.ok)throw Error('Não foi possível ler a imagem original.')
 const img=await createImageBitmap(await r.blob())
 const c=document.createElement('canvas'), uploads=[]
 const prefix='Opacidade-'+Date.now().toString(36)
 try{
  c.width=img.width;c.height=img.height
  const ctx=c.getContext('2d')
  for(const p of values){
   ctx.clearRect(0,0,c.width,c.height);ctx.globalAlpha=p/100;ctx.drawImage(img,0,0)
   const blob=await new Promise(ok=>c.toBlob(ok,'image/png'))
   if(!blob)throw Error('Não foi possível gerar o PNG. Tente uma imagem menor.')
   const name=prefix+'-'+String(p).padStart(3,'0')
   uploads.push(buildImageUpload(new File([blob],name+'.png',{type:'image/png'})).name(name).build())
  }
 }finally{img.close();c.width=0}
 await O.assets.uploadImages(uploads)
 return matchBatch(await O.assets.downloadImages(values.length>1,prefix)||[],prefix,values)
}
O.onReady(()=>{
 const bus=channel(O),pending=new Map()
 let busy=false,running=false,msg='Selecione uma imagem no tabuleiro ou na lista.'
 const report=()=>bus.postMessage({busy,msg})
 async function run({id,p,prepare,live,source}){
  const [i]=await O.scene.items.getItems([id])
  if(i?.type!=='IMAGE')throw Error('Selecione a imagem novamente.')
  const s=state(i)
  if(source&&source!==s.original.url)throw Error('A imagem mudou.')
  if(prepare){
   const missing=levels.filter(v=>!s.versions[v])
   const extra=missing.length?await copies(s.original,missing):{}
   await O.scene.items.updateItems([id],list=>{
    const item=list[0]
    if(item?.image?.url!==i.image.url)throw Error('A imagem mudou.')
    item.metadata[key]={...s,active:i.image.url,versions:{...s.versions,...extra}}
   })
   return 'Pronto. Marque Ao vivo e arraste o controle.'
  }
  if(!Number.isInteger(p)||p<0||p>100)throw Error('Percentual inválido.')
  if(p!==s.percent){
   let image=p===100?s.original:s.versions[p]
   if(!image&&live)throw Error('Prepare o modo ao vivo primeiro.')
   if(!image)image=(await copies(s.original,[p]))[p]
   await O.scene.items.updateItems([id],list=>{
    if(!list.length)throw Error('Item removido.')
    change(list[0],i.image.url,p,image)
   })
  }
  return 'Opacidade aplicada em '+p+'%.'
 }
 async function drain(){
  if(running)return
  running=true
  try{
   while(pending.size){
    const [id,job]=pending.entries().next().value
    pending.delete(id);busy=!job.live
    if(busy){msg='Preparando a imagem…';report()}
    try{msg=await run(job)}
    catch(e){msg=e.message||'Operação cancelada.';pending.delete(id)}
    busy=false;report()
    if(!job.live)O.notification.show(msg).catch(()=>{})
    if(job.live)await new Promise(resolve=>setTimeout(resolve,140))
   }
  }finally{running=false}
 }
 bus.onmessage=({data})=>{
  if(data.status||!data.id||busy)return report()
  pending.set(data.id,data);drain()
 }
})
