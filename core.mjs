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
