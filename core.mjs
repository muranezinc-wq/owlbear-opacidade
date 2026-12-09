export const key='br.mesa.opacidade/state'
export function state(i){
 const s=i.metadata[key]
 return s?.active===i.image.url?s:{original:i.image,percent:100,versions:{}}
}
export function change(i,expected,p,image){
 if(i.type!=='IMAGE'||i.image.url!==expected)throw Error('A imagem mudou. Selecione novamente.')
 const s=state(i), versions={...s.versions}
 if(p!==100)versions[p]=image
 i.image={...(p===100?s.original:image)}
 i.metadata[key]={original:{...s.original},percent:p,active:i.image.url,versions}
}
export const channel=obr=>new BroadcastChannel('opacidade-'+obr.room.id+'-'+obr.player.id)

export const levels=Array.from({length:20},(_,k)=>k*5)
export const ready=s=>levels.every(p=>s.versions[p]?.url)
export function matchBatch(chosen,prefix,values){
 const versions={}
 for(const p of values){
  const name=prefix+'-'+String(p).padStart(3,'0')
  const hit=chosen.find(x=>x.name===name||x.name===name+'.png')
  if(!hit?.image?.url)throw Error('Selecione todas as cópias do lote. A peça não foi alterada.')
  versions[p]=hit.image
 }
 return versions
}
