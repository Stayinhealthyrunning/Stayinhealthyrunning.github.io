import {esc,table} from './charts.js?v=fjall2';
import {tm,q,rank} from './field.js?v=fjall2';
import {resultsFor} from './provider.js';
import {zoneEditions} from './zone-data.js';
const box=document.querySelector('#zone');
const list=box.querySelector('select'),input=box.querySelector('input'),panel=box.querySelector('[data-zone]');
let rows=[],selected=[],seq=0;
function render(){
 const years=+list.value,all=rows.map(r=>r.time);
 const query=input.value.toLocaleLowerCase('sv-SE').trim();
 const matches=rows.filter(r=>r.name.toLocaleLowerCase('sv-SE').includes(query));
 const chosen=selected.map(i=>rows[i]).sort((a,b)=>a.time-b.time);
 const diff=t=>(t<0?'−':t>0?'+':'')+tm(Math.abs(t));
 const filters=['M','K'].map(sex=>'<button type="button" data-podium="'+sex+'">Topp 3 '+(sex==='M'?'herrar':'damer')+'</button>').join('');
 const details=chosen.length?table(['Löpare','Sluttid','Mot snabbast i valet','Mot medianen',''],chosen.map(r=>[esc(r.name),tm(r.time),diff(r.time-chosen[0].time),diff(r.time-q(all)),'<button data-zone-id="'+r.id+'">Ta bort</button>'])):'<p>Välj upp till fem löpare för att jämföra deras sluttider.</p>';
 panel.innerHTML='<p><b>'+years+' · '+rows.length+' målgångar</b> · Median '+tm(q(all))+'</p><div class="actions">'+filters+'<button data-reset>Rensa val</button></div>'+details+
 '<p>'+matches.length+' träffar'+(matches.length>40?' · Visar de första 40. Sök på namn för att begränsa listan.':'')+'</p>'+
 table(['Plats','Löpare','Klass','Klassplats','Sluttid',''],matches.slice(0,40).map(r=>[r.place,esc(r.name),r.sex==='M'?'Herrar':'Damer',r.classRank,tm(r.time),'<button data-zone-id="'+r.id+'" '+(selected.length===5&&!selected.includes(r.id)?'disabled':'')+'>'+(selected.includes(r.id)?'Ta bort':'Välj')+'</button>']));
}
async function load(){
 const id=++seq,meta=zoneEditions.find(m=>m.year===+list.value);
 panel.textContent='Hämtar tider …';selected=[];input.value='';input.disabled=true;
 try{
  const result=await resultsFor(meta,[meta]);
  if(id!==seq)return;
  const s=result[meta.year+'-'+meta.family];
  if(s.gate!==2||s.sha!==meta.sha||s.year!==meta.year||s.km!==null||s.stage!==meta.stage||s.rows.length!==meta.rows||s.names.length!==meta.rows)throw Error();
  rows=s.rows.map(([sex,classRank,time],i)=>({sex,classRank,time,name:s.names[i]})).filter(r=>r.time&&r.name).sort((a,b)=>a.time-b.time);
  const all=rows.map(r=>r.time);rows.forEach((r,i)=>{r.id=i;r.place=rank(r.time,all)});
  input.disabled=false;render();
 }catch{if(id===seq)panel.textContent='Kunde inte läsa resultat. Öppna avsnittet igen för att försöka på nytt.'}
}
box.addEventListener('toggle',()=>{if(box.open&&input.disabled)load()});
list.onchange=load;input.oninput=render;
panel.onclick=ev=>{
 const b=ev.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-reset'))selected=[];
 else if(b.dataset.podium)selected=rows.filter(r=>r.sex===b.dataset.podium).slice(0,3).map(r=>r.id);
 else if(b.hasAttribute('data-zone-id')){
  const id=+b.dataset.zoneId;
  selected=selected.includes(id)?selected.filter(i=>i!==id):[...selected,id].slice(0,5);
 }
 render();
};
