export const K='br.mesa.opacidade2/alpha', L='br.mesa.opacidade2/local'
export const blank=new URL('./blank.png',import.meta.url).href
export const active=i=>i.image.url===blank&&i.metadata[K]
export const original=i=>active(i)?.src||i.image
export const percent=i=>active(i)?.p??100
export function set(i,p){
 if(i.type!=='IMAGE'||!Number.isInteger(p)||p<0||p>100)throw Error('Ajuste inválido.')
 const src={...original(i)}
 if(p===100){i.image=src;delete i.metadata[K];return}
 if(!/^image\/(png|jpeg|webp)$/i.test(src.mime))throw Error('Use PNG, JPEG ou WebP estático.')
 i.metadata[K]={src,p}
 i.image={...src,url:blank,mime:'image/png'}
}
export const channel=O=>new BroadcastChannel('alpha2/'+O.room.id+'/'+O.player.id)
export function render(img,p){
 const c=document.createElement('canvas')
 c.width=img.width;c.height=img.height
 const ctx=c.getContext('2d');ctx.globalAlpha=p/100;ctx.drawImage(img,0,0)
 const url=c.toDataURL('image/webp',.96);c.width=0
 if(!url.startsWith('data:image/'))throw Error('Imagem grande demais.')
 return {url,mime:url.slice(5,url.indexOf(';'))}
}