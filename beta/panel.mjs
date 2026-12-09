import O from 'https://esm.sh/@owlbear-rodeo/sdk@3.1.0?bundle'
import {channel,original,percent,active} from './core.mjs'
const $=id=>document.getElementById(id),pick=$('pick'),level=$('level'),ok=$('ok')
let bus,items=[],seq=0,hold=0
function show(){
 const i=items.find(x=>x.id===pick.value)
 level.disabled=!i||!ok.checked
 $('reset').disabled=!i
 if(Date.now()>hold)level.value=i?percent(i):100
 $('val').value=level.value+'%'
}
async function refresh(follow=false){
 const n=++seq
 try{
 const [all,sel]=await Promise.all([O.scene.items.getItems(),O.player.getSelection()])
 if(n!==seq)return
 items=all.filter(i=>i.type==='IMAGE')
 const prev=pick.value,chosen=items.find(i=>sel?.includes(i.id))
 pick.replaceChildren(new Option('Escolha uma imagem',''),...items.map((i,k)=>new Option((k+1)+'. '+(i.name||i.layer)+(active(i)?' · '+percent(i)+'%':''),i.id)))
 pick.value=follow&&chosen?chosen.id:items.some(i=>i.id===prev)?prev:chosen?.id||''
 show()
 }catch(e){$('msg').textContent='Abra uma cena. '+e.message}
}
pick.onchange=()=>{hold=0;show()}
ok.onchange=()=>{sessionStorage.setItem('alpha-tested',ok.checked?'yes':'no');show()}
function send(p){
 const i=items.find(x=>x.id===pick.value)
 if(!i)return
 hold=Date.now()+450;level.value=p;$('val').value=p+'%'
 bus.postMessage({id:i.id,p,url:original(i).url})
}
level.oninput=()=>send(+level.value)
$('reset').onclick=()=>send(100)
$('test').onclick=()=>bus.postMessage({test:true})
O.onReady(()=>{
 bus=channel(O);bus.onmessage=({data})=>{$('msg').textContent=data.msg;if(data.test)ok.disabled=false;if(data.error){hold=0;refresh()}}
 ok.checked=sessionStorage.getItem('alpha-tested')==='yes';ok.disabled=!ok.checked
 $('test').disabled=false;$('msg').textContent='O teste dura 10 segundos e só aparece para você.'
 O.player.onChange(()=>refresh(true));O.scene.items.onChange(()=>refresh());O.scene.onReadyChange(()=>refresh(true));refresh(true)
})