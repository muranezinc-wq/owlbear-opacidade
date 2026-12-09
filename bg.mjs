import O,{buildImageUpload} from 'https://esm.sh/@owlbear-rodeo/sdk@3.1.0?bundle'
import {state,change,channel} from './core.mjs'
async function copy(original,p){
 if(!/^image\/(png|jpeg|webp)$/i.test(original.mime))throw Error('Use PNG, JPEG ou WebP estático.')
 const r=await fetch(original.url)
 if(!r.ok)throw Error('Não foi possível ler a imagem original.')
 const img=await createImageBitmap(await r.blob())
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height
 const ctx=c.getContext('2d');ctx.globalAlpha=p/100;ctx.drawImage(img,0,0);img.close()
 const blob=await new Promise(ok=>c.toBlob(ok,'image/png'))
 if(!blob)throw Error('Não foi possível gerar o PNG. Tente uma imagem menor.')
 const name='Opacidade-'+p+'-'+Date.now().toString(36)
 const file=new File([blob],name+'.png',{type:'image/png'})
 await O.assets.uploadImages([buildImageUpload(file).name(name).build()])
 const [chosen]=await O.assets.downloadImages(false,name)
 if(!chosen||!chosen.name.includes(name))throw Error('Cópia não confirmada. A cena foi mantida.')
 return chosen.image
}
O.onReady(()=>{
 const bus=channel(O)
 let busy=false,msg='Selecione uma imagem no tabuleiro ou na lista.'
 const report=()=>bus.postMessage({busy,msg})
 bus.onmessage=async({data:{id,p,status}})=>{
 if(status||busy)return report()
 if(!id||!Number.isInteger(p)||p<0||p>100)return
 busy=true;msg='Preparando a imagem…';report()
 try{
 const [i]=await O.scene.items.getItems([id])
 if(i?.type!=='IMAGE')throw Error('Selecione a imagem novamente.')
 const s=state(i)
 if(p!==s.percent){
 const image=p===100?s.original:s.versions[p]||await copy(s.original,p)
 await O.scene.items.updateItems([id],list=>{if(!list.length)throw Error('Item removido.');change(list[0],i.image.url,p,image)})
 }
 msg='Opacidade aplicada em '+p+'%.'
 }catch(e){msg=e.message||'Operação cancelada. Confira as permissões.'}
 finally{busy=false;report();O.notification.show(msg)}
 }
})
