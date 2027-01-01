import {openTrack} from './terrain.js?v=fjall2';
import {routePlot,table} from './charts.js?v=fjall2';
import {fmt,tm,pace} from './field.js?v=fjall2';
import {inspect,legSummary} from './analysis-local.js';
import {seconds} from './metrics.js';
const $=id=>document.getElementById(id);
async function read(path){
 const r=await fetch('/fjall/'+path+'.json'+(path==='idre'?'?v=idre26':''),{signal:globalThis.AbortSignal?.timeout?.(15000)});
 if(!r.ok)throw Error('Kartdata saknas');
 return r.json();
}
async function load(){
 const tracks=await read(document.body.dataset.area);
 await Promise.all(Object.entries(tracks).map(async ([id,t])=>{
  try{
   const p=await read('terrain/profiles/'+id);
   if(t.id!==id||t.race!==document.body.dataset.area||p.hash!==t.hash||p.step!==10||
      p.dm.length!==Math.ceil(t.length/p.step)+1||!p.dm.every(Number.isFinite)||t.points.length!==1101)throw Error('Fel spår');
   t.profile=p;
  }catch{delete tracks[id]}
 }));
 if(!Object.keys(tracks).length)throw Error('Inga spår');
 return tracks;
}
let pending;
export const getTracks=()=>pending??=load();
const km=d=>fmt(d/1000,2);
function show(t,tracks){
 const [top,low,gain,trees]=t.summary,[start,up]=t.hard;
 const x=[0,...t.parts.slice(0,-1).map(p=>p[1]/1000),t.length/1000];
 const stops=x.map((n,i)=>i===0?'Start':i===x.length-1?'Mål':fmt(n,2)+' km');
 $('nature').innerHTML=`<div class="gridCourse"><div class="route">${routePlot(t,true).replace('startPin','naturePin')}<span>GPX ${t.year} · Ortofoto © Lantmäteriet</span></div><div><h3>${km(t.length)} km · cirka ${fmt(gain)} höjdmeter</h3>
 <p>Högsta punkten ligger ${top} m över havet vid ${km(t.peak)} km. Den kilometer som har störst höjdskillnad uppför börjar vid ${km(start)} km och stiger netto ${up} m.</p>
 <p>${trees} % av spårets mätpunkter ligger i trädtäckt mark. Lägsta höjden är ${low} m.</p>
 <a href="/fjall/terrain/?spar=${t.id}&kamera=helikopter&hastighet=30">Utforska banan i 3D</a></div></div>
 <div id="mountBox"></div><details><summary>Höjd och skog längs spåret</summary>${table(['Km','Lägst','Högst','Stigning','Trädtäckt'],t.parts.map(([a,b,hi,lo,g,f])=>[km(a)+'–'+km(b),lo+' m',hi+' m',g+' m',f+' %']))}
 <p>Profilen har provtagits var tionde meter och jämnats ut för att beräkna stigning. Trädtäckning är en uppskattning från ESA WorldCover 2021 v200 (CC BY 4.0). Övrig mark kan även vara myr, vatten eller bebyggelse. Höjd och kartor © Lantmäteriet, Copernicus GLO-30 och © OpenStreetMaps bidragsgivare.</p></details>
 <h3>Spela upp egna tider</h3><p>Ange sluttid i timmar och minuter, exempelvis 5:30. Lägg till mellantider från start för att se tempoväxlingar och personliga insikter. Tiderna stannar i webbläsaren.</p>
 <form id="own" autocomplete="off"><div class="controls"><label>Din sluttid<input name="end" required placeholder="5:30"></label><label>Jämför med en sluttid<input name="other" placeholder="Valfritt"></label></div>
 <details><summary>Dina mellantider vid valfria punkter</summary><div class="controls">${stops.slice(1,-1).map((s,i)=>`<label>${s}<input name="p${i}" placeholder="h:mm:ss"></label>`).join('')}</div></details><div class="actions"><button type="submit" value="table">Analysera tider</button><button type="submit" value="play">Spela upp i 3D</button></div><p role="status" id="ownStatus"></p></form><div id="ownTable"></div>`;
 inspect(t,tracks,$("mountBox"));
 $("own").oninput=()=>{$("ownTable").replaceChildren();$("ownStatus").textContent=""};
 $('own').onsubmit=ev=>{
  ev.preventDefault();
  const data=new FormData(ev.target);
  const val=k=>data.get(k).trim()?seconds(data.get(k))||-1:null;
  const pass=[0,...stops.slice(1,-1).map((_,i)=>val('p'+i)),val('end')],clean=pass.filter(Number.isFinite),other=val('other');
  if(!pass.at(-1)||other===-1||clean.some((n,i)=>i&&n<=clean[i-1])){$('ownStatus').textContent='Ange stigande tider från start i formatet h:mm eller h:mm:ss.';return}
  const ix=pass.flatMap((p,i)=>p===null?[]:[i]);
  const e={track:t,local:true,year:t.year,label:km(t.length)+' km',key:t.id,km:x.at(-1),x:ix.map(i=>x[i]),stops:ix.map(i=>stops[i]),measured:ix.length>2};
  e.rows=[clean,...(other?[[0,...clean.slice(2).map(()=>null),other]]:[])].map((p,i)=>({name:i?'Jämförelse':'Min tid',key:e.key,id:i,code:'M00'+(i+1),status:'OK',pass:p,seg:p.slice(1).map((v,j)=>v&&p[j]!=null?v-p[j]:null),t:p.at(-1),complete:!i}));
  $('ownStatus').textContent='Din snittfart är '+pace(clean.at(-1),e.km)+'.'+(other?' Skillnaden i mål är '+tm(Math.abs(other-clean.at(-1)))+'.':'');
  $('ownTable').innerHTML=legSummary(e,other);
  if(ev.submitter?.value==='play')openTrack(e,e.rows,{name:'Egna tider'});
 };
}
getTracks().then(tracks=>{
 const list=Object.values(tracks).sort((a,b)=>b.year-a.year||(a.official&&b.official?b.length-a.length:0)||Math.abs(a.length-45000)-Math.abs(b.length-45000));
 $('geo').innerHTML='<label>Bana <select id="trackChoice">'+list.map(t=>'<option value="'+t.id+'">'+t.name+' · '+km(t.length)+' km</option>').join('')+'</select></label><div id="nature"></div>';
 $('trackChoice').onchange=ev=>show(tracks[ev.target.value],tracks);
 const first=tracks[document.body.dataset.route]||list[0];
 $('trackChoice').value=first.id;show(first,tracks);
 document.addEventListener('bana',ev=>{
   const next=tracks[ev.detail];
   if(next&&$('trackChoice').value!==next.id){$('trackChoice').value=next.id;show(next,tracks)}
 });
}).catch(()=>{$('geo').textContent='Banan kunde inte läsas. Ladda om sidan.'});
