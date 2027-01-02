// A result key is scoped to an edition. A shared spelling never implies a shared identity.
import {time,seconds} from './metrics.js';
export const nums=xs=>xs.filter(Number.isFinite).sort((a,b)=>a-b);
export function q(xs,f=.5) {
  const values=nums(xs);
  if(!values.length)return null;
  const z=(values.length-1)*f,i=Math.floor(z);
  return values[i]+(z-i)*((values[i+1]??values[i])-values[i]);
}
export const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
export const rank=(t,values)=>t==null?null:1+values.filter(x=>x!=null&&x<t).length;
export function rankIndex(values){
  const index=new Map();
  nums(values).forEach((value,i)=>{if(!index.has(value))index.set(value,i+1)});
  return index;
}
export const fmt=(n,d=1)=>n==null||!Number.isFinite(n)?'–':n.toLocaleString('sv-SE',{maximumFractionDigits:d});
export const tm=t=>Number.isFinite(t)?time(Math.round(t)):'–';
export const pct=(n,total)=>total?fmt(n*100/total)+' %':'–';
export const signed=t=>t==null?'–':(t<0?'−':t>0?'+':'')+tm(Math.abs(t));
export const pace=(t,km,speed=false)=>!(t&&km)?'–':speed?fmt(km*3600/t)+' km/h':tm(t/km).replace(/^0:/,'')+' /km';
export const resultText={OK:'I mål',DNF:'Brutit',DNS:'Ej start'};
export const normalizeName=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’\-–‑.]/g,' ').replace(/\s+/g,' ').trim();
export const displayName=r=>r.name||(r.status==='DNS'?'Ej start':'Namn saknas')+' · '+r.code;
export function searchKeys(r,query){
  const needle=query.trim().toLowerCase();
  const phrase=normalizeName(needle);
  if(phrase&&r.searchName&&phrase.split(' ').every(word=>r.searchName.includes(word)))return true;
  const place=/^(plats|totalt)\s+(\d+)$/.exec(needle);
  if(place)return (place[1]==='plats'?r.rank:r.total)===+place[2];
  if(/^\d{1,2}:\d\d:\d\d$/.test(needle))return !!r.t&&r.t===seconds(needle);
  if(/^\d{1,2}:\d\d$/.test(needle))return !!r.t&&tm(r.t).startsWith(needle.replace(/^0(?=\d)/,'')+':');
  return [r.code,r.year,r.rank?'plats '+r.rank:'',r.total?'totalt '+r.total:'',resultText[r.status],r.status,tm(r.t),r.sex==='K'?'Kvinnor':r.sex==='M'?'Män':'Öppen'].join(' ').toLowerCase().includes(needle);
}
export const byTime=(a,b)=>(a.t??Infinity)-(b.t??Infinity);
export const finished=rows=>rows.filter(r=>r.t).sort(byTime);
export const checkpoint=(s)=>s.replace(/(\D)(\d+)$/,'$1 · $2 km');
export function edition(meta,snapshot,track) {
  const {year,family,label,rows:n}=meta,key=year+'-'+family;
  const km=meta.km;
  if(snapshot.gate!==2||snapshot.rows.length!==n||snapshot.km!==km||snapshot.year!==year||snapshot.source!==meta.source||snapshot.stage!==meta.stage||snapshot.sha!==meta.sha||track&&track.id!==meta.route)throw Error(key);
  const measured=snapshot.rows.some(a=>a.slice(3).some(Boolean));
  const names=measured?snapshot.stops.map((s,i)=>s+' · '+fmt(snapshot.distances[i],3)+' km'):[];
  const x=[0,...(measured?snapshot.distances:[]),km];
  if(names.length+2!==x.length||!x.every((d,i)=>!i||d>x[i-1]))throw Error('Kontrollordning');
  const stops=['Start',...names,'Mål'];
  if(!Array.isArray(snapshot.names)||snapshot.names.length!==n)throw Error('Namnlistan matchar inte upplagan');
  const rows=snapshot.rows.map(([sex,place,t,...splits],i)=>{
    const status=Number.isInteger(place)?'OK':place;
    const pass=[status==='DNS'?null:0,...(measured?splits:[]),t];
    if(pass.length!==x.length)throw Error('Fel antal passeringar');
    const valid=pass.filter(Number.isFinite);
    if(!(status in resultText)||!['K','M','X'].includes(sex)||!!t!==(status==='OK')||
      (status==='DNS'&&valid.length)||!valid.every((p,i)=>Number.isInteger(p)&&p>=0&&(!i||p>valid[i-1])))throw Error('Resultat');
    const code=sex+String(i+1).padStart(3,'0');
    const name=snapshot.names[i];
    if(name!==null&&(status==='DNS'||typeof name!=='string'||name.length>96||!/^[\p{L}\p{M} .’'‑–·-]+$/u.test(name)))throw Error('Felaktigt namnformat');
    const seg=pass.slice(1).map((p,j)=>p==null||pass[j]==null?null:p-pass[j]);
    return {code,name,searchName:normalizeName(name),id:key+'-'+snapshot.sha.slice(0,12)+'-'+code,year,family,key,label,sex,status,rank:t?place:null,t,pass,seg,
      complete:!!t&&measured&&seg.every(Boolean),last:pass.findLastIndex(Number.isFinite)};
  });
  const result={...meta,key,km,stops,x,measured,rows,track,clubs:snapshot.clubs,sha:snapshot.sha};
  const fin=finished(rows),times=fin.map(r=>r.t);
  // The sort order already contains all information about ties.
  for(const r of rows){r.total=null;r.percent=null}
  for(let i=0;i<fin.length;){
    let j=i+1;
    while(j<fin.length&&fin[j].t===fin[i].t)j++;
    for(let k=i;k<j;k++){fin[k].total=i+1;fin[k].percent=100*j/fin.length}
    i=j;
  }
  return {...result,fin,times,median:q(times),openClass:rows.some(r=>r.sex==='X')};
}
// Editions and their timing rows are read-only after import. Reuse rankings
// when changing the highlighted runner, interval or target on the same page.
const summaries=new WeakMap();
export function field(e,sex='') {
  if(!summaries.has(e))summaries.set(e,new Map());
  const cache=summaries.get(e);
  if(!cache.has(sex))cache.set(sex,tabulate(e,sex));
  return cache.get(sex);
}
function tabulate(e,sex) {
  const rows=e.rows.filter(r=>!sex||r.sex===sex),fin=finished(rows),times=fin.map(r=>r.t);
  const start=rows.filter(r=>r.status!=='DNS').length,complete=fin.filter(r=>r.complete);
  const stations=e.x.map((km,i)=>{
    const passages=rows.filter(r=>r.pass[i]!=null);
    const all=passages.map(r=>r.pass[i]);
    
    const times=fin.map(r=>r.pass[i]).filter(Number.isFinite);
    return {km,i,name:e.stops[i],all,times,median:q(times),count:all.length,
      lastDNF:rows.filter(r=>r.status==='DNF'&&r.last===i).length};
  });
  const legs=stations.slice(1).map((to,i)=>{
    const from=stations[i],km=to.km-from.km;
    const participants=fin.filter(r=>r.seg[i]).sort((a,b)=>a.seg[i]-b.seg[i]);
    const values=participants.map(r=>r.seg[i]);
    const retention=r=>100*(km/r.seg[i])/(e.km/r.t);
    // Compare the very same finishers at both ends. Ties share rank.
    const positions=new Map();
    const before=rankIndex(participants.map(r=>r.pass[i]));
    const after=rankIndex(participants.map(r=>r.pass[i+1]));
    const gains=i===0?[]:participants.map(r=>{
      const start=before.get(r.pass[i]),end=after.get(r.pass[i+1]);
      const row={r,start,end,gain:start-end};
      positions.set(r,row);
      return row;
    }).sort((a,b)=>b.gain-a.gain);
    return {from,to,km,i,participants,positions,values,retention,gains,
      median:q(values),iqr:q(values,.75)-q(values,.25),relative:q(participants.map(retention)),
      name:(i?from.name.split(' ·')[0]:'Start')+' – '+to.name.split(' ·')[0]};
  });
  const names=legs.map(l=>l.name);
  for(const leg of legs){
    if(names.indexOf(leg.name)!==names.lastIndexOf(leg.name))
      leg.name+=' ('+fmt(leg.from.km)+'–'+fmt(leg.to.km)+' km)';
  }
  return {rows,fin,times,complete,start,dnf:start-fin.length,dns:rows.length-start,
    median:q(times),mean:mean(times),stations,legs};
}
export function gap(a,b) {return a==null||b==null?null:a-b}
export function match(a,b) {
  return a.key===b.key?{gap:gap(a.t,b.t),pass:a.pass.map((p,i)=>gap(p,b.pass[i])),seg:a.seg.map((s,i)=>gap(s,b.seg[i]))}:null;
}
export function strategy(e,goal,stopMinutes,sex,method='median',start='06:00') {
  if(!Number.isInteger(goal)||goal<=0||!Number.isInteger(stopMinutes)||stopMinutes<0||stopMinutes*60>=goal||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start))return null;
  const f=field(e,sex),stop=stopMinutes*60,run=goal-stop;
  const near=f.complete.filter(r=>Math.abs(r.t-goal)<=goal*.1);
  const ref=method==='near'?near:f.complete;
  const historical=e.measured&&method!=='even'&&ref.length>=5;
  const x=e.measured?e.x:Array.from({length:6},(_,i)=>e.km*i/5);
  const weights=x.slice(1).map((d,i)=>historical?q(ref.map(r=>r.seg[i]/r.t)):d-x[i]);
  const sum=weights.reduce((s,w)=>s+w,0);
  const [h,m]=start.split(':').map(Number);
  let progress=0,last=0;
  const legs=weights.map((w,i)=>{
    progress+=w;
    const target=Math.round(run*(progress/sum));
    const moving=target-last;last=target;
    const before=Math.round(stop*i/(weights.length-1));
    const after=Math.round(stop*Math.min(i+1,weights.length-1)/(weights.length-1));
    const arrival=target+before,clock=arrival+3600*h+60*m;
    return {name:e.measured?e.stops[i+1]:i===4?'Mål':(i+1)*20+' %',km:x[i+1],moving,
      stop:after-before,arrival,departure:target+after,pace:pace(moving,x[i+1]-x[i]),
      wall:tm(clock%86400)+(clock>=86400?' (+'+Math.floor(clock/86400)+' d)':'')};
  });
  if(legs.some(l=>l.moving<=0))return null;
  return {legs,count:ref.length,historical,run,goal,stop};
}
export function replayRows(e,rows) {
  if(rows.length<1||rows.length>5||new Set(rows.map(r=>r.id)).size!==rows.length||
    rows.some(r=>r.key!==e.key||!r.t))throw Error('Välj målgångar i samma lopp.');
  return rows.map(r=>({name:r.code,display:displayName(r),sex:r.sex,
    points:r.pass.flatMap((p,i)=>p==null?[]:[[e.x[i]/e.km,p]])}));
}
// Finish time first. Break ties with the official class placement, then list order.
export function podium(e,sex){
  return e.fin.filter(r=>sex==="all"||r.sex===sex).sort((a,b)=>a.t-b.t||a.rank-b.rank).slice(0,3);
}

