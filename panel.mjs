import O from 'https://esm.sh/@owlbear-rodeo/sdk@3.1.0?bundle'
import {state,channel,ready} from './core.mjs?v=11'
const $=id=>document.getElementById(id),pick=$('pick'),level=$('level'),pic=$('pic')
let items=[],bus,seq=0,busy=false
function draw(){ $('val').value=level.value+'%';pic.style.opacity=level.value/100 }
const live=$('live'),prepare=$('prepare')
function input(){
 draw()
 if(live.checked&&!busy)bus.postMessage({id:pick.value,p:Number(level.value),live:true,source:pic.src})
}
level.oninput=input
live.onchange=()=>{level.step=live.checked?5:1;draw();show()}
prepare.onclick=()=>bus.postMessage({id:pick.value,prepare:true})
for(const p of [0,25,50,75,100]){let b=document.createElement('button');b.textContent=p+'%';b.onclick=()=>{level.value=p;input()};$('steps').append(b)}
function show(){
 const i=items.find(x=>x.id===pick.value)
 $('apply').disabled=$('restore').disabled=!i||busy
 const prepared=!!i&&ready(state(i))
 if(!prepared||pic.dataset.id!==i?.id)live.checked=false
 live.disabled=!prepared||busy
 level.step=live.checked?5:1
 prepare.disabled=!i||prepared||busy
 prepare.textContent=prepared?'Modo ao vivo preparado':'Preparar modo ao vivo'
 $('apply').disabled ||= live.checked
 if(!i){pic.removeAttribute('src');delete pic.dataset.id;return}
 const s=state(i)
 if(pic.dataset.id!==i.id||pic.dataset.url!==i.image.url){
 pic.dataset.id=i.id;pic.dataset.url=i.image.url;pic.src=s.original.url;if(!live.checked)level.value=s.percent;draw()}
}
pick.onchange=show
async function refresh(follow=false){
 const n=++seq
 try{
 const ready=await O.scene.isReady()
 const [all,sel]=ready?await Promise.all([O.scene.items.getItems(),O.player.getSelection()]):[[],[]]
 if(n!==seq)return
 items=all.filter(i=>i.type==='IMAGE')
 const old=pick.value,selected=items.find(i=>sel?.includes(i.id))
 pick.replaceChildren(new Option(items.length?'Escolha uma imagem':'Nenhuma imagem na cena',''),...items.map((i,k)=>new Option((k+1)+'. '+(i.name||i.layer)+' · '+state(i).percent+'%',i.id)))
 pick.value=(follow&&selected?selected.id:items.some(i=>i.id===old)?old:selected?.id)||''
 show()
 }catch(e){$('msg').textContent=e.message}
}
function send(p){if(!pick.value||busy)return;$('msg').textContent='Aguardando a extensão…';bus.postMessage({id:pick.value,p})}
$('apply').onclick=()=>send(Number(level.value));$('restore').onclick=()=>{level.value=100;draw();send(100)}
show()
O.onReady(()=>{
 bus=channel(O);bus.onmessage=({data})=>{busy=data.busy;$('msg').textContent=data.msg;show();refresh()}
 bus.postMessage({status:true})
 O.player.onChange(()=>refresh(true));O.scene.items.onChange(()=>refresh());O.scene.onReadyChange(()=>refresh(true));refresh(true)
})
