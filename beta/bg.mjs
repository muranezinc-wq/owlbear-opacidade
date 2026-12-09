import O,{buildImage} from 'https://esm.sh/@owlbear-rodeo/sdk@3.1.0?bundle'
import {K,L,channel,original,percent,active,set,render} from './core.mjs'
O.onReady(()=>{
 const bus=channel(O),local=O.scene.local,shared=O.scene.items,cache=new Map(),pending=new Map()
 const say=(msg,extra={})=>bus.postMessage({msg,...extra})
 const fail=e=>say((e.message||String(e))+' Se necessário, restaure a peça.',{error:true})
 async function bitmap(src){
  if(!src.url.startsWith('https://'))throw Error('Use uma imagem HTTPS.')
  if(cache.has(src.url))return cache.get(src.url)
  const r=await fetch(src.url,{credentials:'omit'})
  if(!r.ok)throw Error('Falha ao abrir a imagem.')
  const img=await createImageBitmap(await r.blob())
  if(cache.size>=3){const k=cache.keys().next().value;cache.get(k).close();cache.delete(k)}
  cache.set(src.url,img);return img
 }
 async function test(){
  const w=await O.viewport.getWidth(),h=await O.viewport.getHeight()
  const pos=await O.viewport.inverseTransformPoint({x:w/2,y:h/2})
  const c=document.createElement('canvas');c.width=c.height=140
  const x=c.getContext('2d');x.fillStyle='#008bff';x.fillRect(0,0,140,140)
  x.fillStyle='white';x.font='bold 42px sans-serif';x.fillText('50%',25,85)
  const image={width:140,height:140,...render(c,50)}
  const item=buildImage(image,{dpi:await O.scene.grid.getDpi(),offset:{x:70,y:70}}).position(pos).layer('ATTACHMENT').build()
  item.disableHit=true
  await local.addItems([item])
  setTimeout(()=>local.deleteItems([item.id]).catch(()=>{}),10000)
  say('Confira o centro do tabuleiro. Só marque a caixa se enxergar o quadrado azul com 50%.',{test:true})
 }
 let dirty=false,drawing=false
 async function sync(){
  dirty=true;if(drawing)return
  drawing=true
  try{while(dirty){
   dirty=false
   if(!await O.scene.isReady())continue
   const all=await shared.getItems(),locals=(await local.getItems()).filter(i=>i.metadata[L])
   const wanted=all.filter(i=>i.type==='IMAGE'&&active(i)&&percent(i)>0&&i.visible)
   const stale=locals.filter(l=>!wanted.some(i=>i.id===l.metadata[L].id))
   if(stale.length)await local.deleteItems(stale.map(i=>i.id))
   for(const i of wanted)try{
    const old=locals.find(l=>l.metadata[L].id===i.id)
    const src=original(i),p=percent(i)
    const sig=JSON.stringify([src.url,p,i.position,i.rotation,i.scale,i.grid,i.layer,i.zIndex])
    if(old?.metadata[L].sig===sig)continue
    const image=old?.metadata[L].p===p&&old.metadata[L].url===src.url?old.image:{...src,...render(await bitmap(src),p)}
    const props={image,grid:i.grid,position:i.position,rotation:i.rotation,scale:i.scale,layer:i.layer,zIndex:i.zIndex,attachedTo:i.id,disableHit:true,disableAutoZIndex:true,locked:true,metadata:{[L]:{id:i.id,sig,p,url:src.url}}}
    if(old)await local.updateItems([old.id],list=>{if(list.length)Object.assign(list[0],props)})
    else await local.addItems([{...buildImage(image,i.grid).build(),...props}])
   }catch(e){fail(e)}
  }}catch(e){fail(e)}finally{drawing=false}
 }
 let writing=false
 async function drain(){
  if(writing)return
  writing=true
  try{while(pending.size){
   const [id,{p,url}]=pending.entries().next().value;pending.delete(id)
   try{
    const [i]=await shared.getItems([id])
    if(!i||original(i).url!==url)throw Error('A peça mudou.')
    if(p<100&&!active(i))await bitmap(original(i))
    if(p!==percent(i))await shared.updateItems([id],list=>{
     if(!list.length||original(list[0]).url!==url)throw Error('A peça mudou.')
     set(list[0],p)
    })
    say(p===100?'Original restaurado.':'Ajuste enviado à cena · '+p+'%')
   }catch(e){fail(e)}
   await new Promise(resolve=>setTimeout(resolve,90))
  }}finally{writing=false}
 }
 bus.onmessage=({data})=>{if(data.test)test().catch(fail);else if(data.id){pending.set(data.id,data);drain()}}
 shared.onChange(sync);O.scene.onReadyChange(sync);sync()
})