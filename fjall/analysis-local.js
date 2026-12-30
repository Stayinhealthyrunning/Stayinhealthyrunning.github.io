import {fmt,tm,pace,signed} from './field.js?v=fjall2';
import {table} from './charts.js?v=fjall2';
import {seconds} from './metrics.js';
export function altitude(t,d){
 const {dm,step}=t.profile,i=Math.min(Math.floor(d/step),dm.length-2);
 const fraction=(d-i*step)/Math.min(step,t.length-i*step);
 return Math.round((dm[i]+fraction*(dm[i+1]-dm[i]))/10);
}
export function schedule(t,goal,minutes,start,climb){
 const n=t.parts.length,rest=minutes*60,run=goal-rest;
 if(!Number.isInteger(goal)||!Number.isInteger(minutes)||minutes<0||run<=0||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||n<2)return null;
 const [h,m]=start.split(':').map(Number),zero=h*3600+m*60;
 const weights=t.parts.map(([a,b,,,up],i)=>(i===n-1?t.length:b)-a+(climb?10*up:0));
 const sum=weights.reduce((a,b)=>a+b,0);
 let spent=0,previous=0;
 const plan=t.parts.map(([a,b,,,up],i)=>{
  spent+=weights[i];
  const distance=i===n-1?t.length:b;
  const target=Math.round(run*spent/sum);
  const moving=target-previous;previous=target;
  const before=Math.round(rest*i/(n-1)),after=Math.round(rest*Math.min(i+1,n-1)/(n-1));
  const arrival=target+before,wall=zero+arrival;
  return {distance,up,moving,arrival,stop:after-before,wall:tm(wall%86400)+(wall>=86400?' (+'+Math.floor(wall/86400)+' d)':''),speed:pace(moving,(distance-a)/1000)};
 });
 return plan.some(p=>p.moving<=0)?null:plan;
}
const km=d=>fmt(d/1000,2);
export function inspect(t,tracks,root){
 const all=Object.values(tracks).filter(o=>Math.abs(o.length/t.length-1)<.12).sort((a,b)=>b.year-a.year);
 const max=Math.max(...all.map(o=>o.summary[0]))+15,min=Math.min(...all.map(o=>o.summary[1]))-15;
 const x=d=>1000*d/t.length,y=h=>166-154*(h-min)/(max-min);
 const line=o=>Array.from({length:501},(_,i)=>i*2+','+y(altitude(o,o.length*i/500)).toFixed(1)).join(' ');
 const peers=all.filter(o=>o!==t);
 root.innerHTML=`<div class="mountFacts">${[['GPX',km(t.length)+' km'],['Stigning','≈ '+fmt(t.summary[2])+' m'],['Topp',t.summary[0]+' m'],['Trädtäckt',t.summary[3]+' %'],['Brantaste km','+'+t.hard[1]+' m']].map(([label,v])=>'<div><small>'+label+'</small><strong>'+v+'</strong></div>').join('')}</div>
 <h3>Höjd längs banan</h3><div class="mountLegend"><b>Valt spår · ${t.year}</b>${peers.map(p=>'<span>Jämför med '+p.year+'</span>').join('')}</div>
 <svg class="mountPlot" viewBox="0 0 1000 178" preserveAspectRatio="none" role="img" aria-label="Höjdprofil från start till mål">
 ${[.25,.5,.75].map(v=>'<path d="M0 '+(v*178)+'h1000" stroke="#ccd5db"/>').join('')}
 <polygon points="0,178 ${line(t)} 1000,178" fill="var(--green)" opacity=".1"/>
 ${peers.map(p=>'<polyline points="'+line(p)+'" fill="none" stroke="#64748b" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>').join('')}
 <polyline points="${line(t)}" fill="none" stroke="var(--green)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
 <path id="mountCursor" stroke="var(--forest)" stroke-width="3"/></svg>
 <input id="mountKm" type="range" min="0" max="${Math.round(t.length)}" step="1" value="${t.peak}" aria-label="Position längs GPX-spåret i meter">
 <output id="mountReading"></output><div class="actions"><button type="button" id="mountPeak">Högsta punkt</button><button type="button" id="mountClimb">Störst höjdökning på 1 km</button></div>
 ${peers.length?'<p class="hint">Kurvorna jämför samma andel av respektive bana. Avstånden och platserna kan skilja sig.</p>'+table(['År','GPX','Stigning','Högsta punkt','Trädtäckt'],all.map(o=>[o.year,km(o.length)+' km',o.summary[2]+' m',o.summary[0]+' m vid '+km(o.peak)+' km',o.summary[3]+' %'])):''}
 <details class="ownPlan"><summary>Planera din tid längs spåret</summary><p>Egen beräkning på GPX-spåret. Delmålen är beräkningspunkter och kan sakna vätskestation. Stopptiden fördelas lika mellan delmålen före mål.</p>
 <form id="mountPlan" autocomplete="off"><label>Måltid<input name="goal" required placeholder="5:30"></label><label>Starttid<input type="time" required name="start" value="08:00"></label><label>Stopp totalt (min)<input type="number" min="0" required name="minutes" value="0"></label><label>Fördelning<select name="model"><option value="up">Med stigning</option><option value="even">Jämn fart</option></select></label><button>Beräkna</button></form>
 <p class="hint">Med stigning räknas 100 höjdmeter uppför som 1 km extra i tidsfördelningen. Det är en tumregel. Underlag, väder och utförslöpning ingår inte.</p>
 <div id="mountOutput" aria-live="polite"></div></details>`;
 const $=id=>root.querySelector('#'+id),slider=$('mountKm');
 function update(){
  const d=Math.min(t.length,+slider.value),z=altitude(t,d);
  const msg=km(d)+' km · '+z+' m ö.h.'+peers.map(p=>' · '+p.year+' vid '+km(p.length*d/t.length)+' km, '+altitude(p,p.length*d/t.length)+' m ö.h.').join('');
  $('mountReading').textContent=msg;slider.setAttribute('aria-valuetext',msg);
  $('mountCursor').setAttribute('d','M'+x(d)+' 0v178');
  const pin=document.getElementById('naturePin'),point=t.points[Math.round(d/t.length*(t.points.length-1))];
  if(pin){pin.setAttribute('cx',point[0]);pin.setAttribute('cy',point[1])}
 }
 slider.oninput=update;
 $('mountPeak').onclick=()=>{slider.value=t.peak;update()};
 $('mountClimb').onclick=()=>{slider.value=t.hard[0];update()};
 update();
 const out=$('mountOutput'),form=$('mountPlan');
 form.oninput=()=>out.replaceChildren();
 form.onsubmit=ev=>{
  ev.preventDefault();
  const data=new FormData(form),plan=schedule(t,seconds(data.get('goal')),+data.get('minutes'),data.get('start'),data.get('model')==='up');
  if(!plan){out.textContent='Kontrollera måltid och stopp. Ange måltiden som h:mm eller h:mm:ss.';return}
  const head=['Km','Stigning (m)','Löptid','Tempo','Från start','Ankomst','Stopp'];
  const rows=plan.map(p=>[km(p.distance),p.up,tm(p.moving),p.speed,tm(p.arrival),p.wall,tm(p.stop)]);
  out.innerHTML='<p class="insight">Beräknad målgång '+plan.at(-1).wall+' · '+km(t.length)+' km</p>'+table(head,rows)+'<button type="button">Hämta planen som CSV</button>';
  out.querySelector('button').onclick=()=>{
    const csv=[head,...rows].map(row=>row.map(v=>'"'+v+'"').join(';')).join('\r\n');
    const a=document.createElement('a');a.download=t.id+'-plan.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
 };
}
export function legSummary(e,other){
 const r=e.rows[0];
 const rows=r.seg.map((v,i)=>[e.stops[i+1],tm(r.pass[i+1]),tm(v),pace(v,e.x[i+1]-e.x[i]),signed(r.pass[i+1]-(other||r.t)*e.x[i+1]/e.km)]);
 return table(['Punkt','Från start','Deltid','Tempo','Mot jämn fart'],rows)+'<p class="hint">Minus betyder före jämn fart för '+(other?'jämförelsetiden':'din sluttid')+'. Endast angivna tider används.</p>';
}
