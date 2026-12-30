import {field,fmt,tm,pace,rankIndex,pct,q,mean,signed,resultText} from './field.js?v=fjall2';
import {plot,ticks,hint,sub,table,routePlot,esc,bar} from './charts.js?v=fjall2';
import {btn,title,link,sexText,kpi} from './panels.js?v=fjall2';

const select=(id,label,pairs,chosen)=>`<label>${label}<select id="${id}">${pairs.map(([v,t])=>`<option value="${v}" ${chosen===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const pm=n=>n==null?'–':(n>0?'+':'')+n;
const minimum=5;
const times=(rows,i)=>rows.map(r=>r.pass[i]);
const signedPct=n=>(n>0?'+':'')+fmt(n)+' %';
const performance=(r,leg)=>r.seg[leg.i]&&leg.values.length>=minimum?100*(1-r.seg[leg.i]/leg.median):null;

// Compare the same set of runners at both ends. Intermediate missing data
// disqualifies individual split metrics but not a recorded two-point elapsed time.
export function between(e,sex,start,end,sort='time'){
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||start>=end||end>=e.x.length)throw Error('Kontrollordning');
  const km=e.x[end]-e.x[start];
  const rows=e.fin.filter(r=>(!sex||r.sex===sex)&&r.pass[start]!=null&&r.pass[end]!=null);
  const a=times(rows,start),b=times(rows,end);
  const values=rows.map((r,i)=>b[i]-a[i]);
  const med=rows.length>=minimum?q(values):null;
  const left=rankIndex(a),right=rankIndex(b),places=rankIndex(values);
  const items=rows.map((r,i)=>{
    const t=values[i],gain=start?left.get(a[i])-right.get(b[i]):null;
    return {r,t,km,gain,delta:med==null?null:t-med,index:100*(km/t)/(e.km/r.t),place:places.get(t)};
  });
  const metric=sort==='gain'&&start?'gain':sort==='speed'?'index':'time';
  items.sort((a,b)=>(metric==='time'?0:b[metric]-a[metric])||a.t-b.t||a.r.t-b.r.t);
  return {items,med,km};
}

export function stretch(e,sex,from=0,to=e.x.length-1,metric='time',detail=false) {
  if(!e.measured)return '';
  const pick=e.stops.map((n,i)=>[i,n]);
  const filter=[['time','Snabbaste tid'],['speed','Högst fart mot eget snitt'],...(from?[['gain','Flest vunna platser']]:[])];
  if(!from&&metric==='gain')metric='time';
  const {items,med,km}=between(e,sex,from,to,metric);
  const variety=items.length>=10?tm(q(items.map(p=>p.t),.75)-q(items.map(p=>p.t),.25)):'–';
  const sprint=items.slice(0,detail?items.length:5);
  const map=!e.track?'':`<div class="route focusRoute">${routePlot(e.track,false,[e.x[from]/e.km,e.x[to]/e.km])}<span>GPX ${e.track?.year} · Ortofoto © Lantmäteriet</span></div>`;
  const controls=`<div class="controls">${select('intervalStart','Från',pick.slice(0,-1),from)}${select('intervalEnd','Till',pick.slice(from+1),to)}${select('intervalSort','Rangordna efter',filter,metric)}</div>`;
  const rows=sprint.map(({r,t,gain,place,delta,index})=>[link(r),place,!e.track?tm(t):btn('watch',tm(t),r.id+':'+r.pass[from],'link'),pace(t,km),signed(delta),fmt(index)+' %',pm(gain),tm(r.t)]);
  const body=table(['Löpare','Sträckplats','Deltid','Tempo','Mot median','Fartindex','Vunna platser','Sluttid'],rows);
  const actions=(items.length>5?btn('expandInterval',detail?'Visa topp fem':'Visa alla '+items.length):'');
  return title('Välj en egen delsträcka','segments')+hint(sexText(sex)+' · '+e.label+' '+e.year+'. Välj två kontroller och se vilka som var snabbast mellan dem.')+
    `<div class="intervalGrid"><div>${controls}<div class="metrics">${kpi('Distans',fmt(km,2)+' km','Nominellt')}${kpi('I urvalet',items.length,'Fullföljande med båda tiderna')}${kpi('Median',tm(med),'Deltid')}${kpi('Tidsspridning',variety,'P75 minus P25')}</div></div>${map}</div>`+
    (!e.track?'':hint('Rött visar vald del av referensspåret. Kontrollernas lägen är ungefärliga. Klicka på en deltid för att följa löparen från den första kontrollen.'))+
    (items.length?body+`<div class="actions">${actions}</div>`:hint('Inga målgångar har båda dessa tider i urvalet.'))+
    hint('Placeringarna räknas vid båda kontrollerna bland samma fullföljande. Vid start finns ingen inbördes placering. Fartindex 100 % motsvarar löparens egen snittfart.');
}

export const dimensions=['Starkast avslutning','Störst avancemang','Jämnast tempo','Bäst mot medianen','Snabbaste delsträcka'];
export function exceptional(f,mode) {
  const rows=mode===0?f.legs.at(-1).participants:mode===1?f.fin.filter(r=>r.pass[1]!=null):f.complete;
  if(mode===0)return rows.map(r=>{
    const i=r.seg.length-1,leg=f.legs[i];
    return {r,i,value:100*(1-(r.seg[i]/leg.km)/(r.t/leg.to.km))};
  }).sort((a,b)=>b.value-a.value||a.r.t-b.r.t);
  const first=rankIndex(times(rows,1)),last=rankIndex(rows.map(r=>r.t));
  if(mode===1)return rows.map(r=>({r,i:r.seg.length-1,value:first.get(r.pass[1])-last.get(r.t)})).filter(item=>item.value>0).sort((a,b)=>b.value-a.value||a.r.t-b.r.t);
  return rows.map(r=>{
    const paces=f.legs.map(l=>r.seg[l.i]/l.km);
    const m=mean(paces),spread=100*Math.sqrt(mean(paces.map(x=>(x-m)**2)))/m;
    let i=r.seg.length-1;
    if(mode===2)return {r,i,value:spread};
    if(mode===3){
      const perf=f.legs.map(l=>performance(r,l));
      if(!perf.some(Number.isFinite))return null;
      const value=Math.max(...perf.filter(Number.isFinite));
      return {r,i:perf.indexOf(value),value};
    }
    const value=Math.min(...paces);
    return {r,i:paces.indexOf(value),value};
  }).filter(Boolean).sort((a,b)=>(mode===2||mode===4?1:-1)*(a.value-b.value)||a.r.t-b.r.t);
}

export function highlights(e,sex,mode=0){
  if(!e.measured)return '';
  const f=field(e,sex),results=exceptional(f,mode);
  const explanation=['Jämför tempot på slutsträckan med löparens snittempo i loppet. Positivt värde betyder att löparen tog mindre tid per kilometer på slutet.',
   'Antal platser från första kontrollen till målet bland fullföljande med tid vid första kontrollen.',
   'Variation i minuter per kilometer mellan delsträckorna, mätt som standardavvikelse delat med medeltempo. Lägst värde är jämnast.',
   'Varje löpares största procentuella tidsvinst mot medianen på en delsträcka med minst fem tider.',
   'Snabbaste tempo på en enskild delsträcka per löpare. Avståndet är nominellt.'][mode];
  const rows=results.slice(0,5).map(({r,i,value})=>[link(r),mode===1?'Första kontroll till mål':mode===2?'Hela loppet':f.legs[i].name,
    mode===1?pm(value):mode===2?fmt(value,2)+' %':mode===4?pace(value,1):signedPct(value),tm(r.t),
    !e.track?'–':btn('watch','Följ i 3D',r.id+':'+(mode===1||mode===2?0:r.pass[i]),'link')]);
  const sort=select('highlightMode','Visa',dimensions.map((t,i)=>[i,t]),mode);
  return `<div class="sectionTop"><h2>Lopp som sticker ut</h2><div class="controls">${sort}</div></div>`+
    hint(sexText(sex)+' · '+(mode===0?f.legs.at(-1).participants.length+' med tid på slutsträckan. ':mode===1?f.fin.filter(r=>r.pass[1]!=null).length+' med första tid och sluttid. ':f.complete.length+' fullständiga tidsserier. ')+explanation)+
    (rows.length?table(['Löpare','Sträcka',['Tempo mot eget snitt','Vunna platser','Tempospridning','Tid mot median','Tempo'][mode],'Sluttid','Uppspelning'],rows):hint(mode===1?'Inga registrerade avancemang i urvalet.':'För få jämförbara tider i urvalet.'))+
    `<div class="grid2">${['K','M'].map(s=>{
      const leg=field(e,s).legs.at(-1);
      const rows=leg.participants.slice(0,5).map(r=>[link(r),!e.track?tm(r.seg.at(-1)):btn('watch',tm(r.seg.at(-1)),r.id+':'+r.pass.at(-2),'link'),pace(r.seg.at(-1),leg.km),tm(r.t)]);
      return sub('Snabbast på sista delsträckan · '+sexText(s).toLowerCase(),hint(leg.name+' · '+fmt(leg.km)+' km')+(rows.length?table(['Löpare','Deltid','Tempo','Sluttid'],rows):hint('Ingen komplett avslutning i klassen.')));
    }).join('')}</div>`;
}


export function classes(e){
  const groups=['K','M'].map(s=>field(e,s));
  const palette=['#2261c0','#a32f87'];
  const legend=hint('<b class="blue">Kvinnor</b> och <b class="purple">män</b> · minst fem tider per mätpunkt.');
  const intro=title('Klasser och fart genom loppet','distribution');
  if(!e.measured)return intro+hint('Kontrolltider saknas för den här upplagan.');
  const traces=(fn,desc,format=v=>fmt(v)+' %')=>plot(groups.map((g,i)=>({values:[null,...g.legs.map(l=>l.values.length>=5?fn(l):null)],color:palette[i]})),ticks(e),format,desc)+legend;
  const pacePlot=sub('Mediantempo per delsträcka',traces(l=>l.median/l.km,'Mediantempo för fullföljande per klass',v=>tm(v).replace(/^0:/,'')+' /km'));
  const retention=sub('Fart jämfört med egen snittfart',traces(l=>l.relative,'Median av sträckans hastighet jämfört med den enskildes snittfart')+hint('100 % betyder samma fart som i loppet som helhet.'));
  const dnf=sub('Sista passering per klass',table(['Kontroll','Kvinnor','Män','Totalt'],e.stops.slice(0,-1).map((s,i)=>{
    const stops=groups.map(g=>g.stations[i].lastDNF);
    return [i?s:'Ingen passering',...stops,stops[0]+stops[1]];
  }))+hint('Sista kända mätpunkt för den som bröt. Exakt plats för avbrottet är okänd.'));
  const flow=sub('Hur långt nådde startfältet?',table(['Kontroll','Kvinnor','Män'],e.stops.map((s,i)=>[s,...groups.map(g=>{
    const n=g.rows.filter(r=>r.last>=i).length;
    return n+' · '+pct(n,g.start);
  })]))+hint('En senare passering visar även att löparen tog sig minst så här långt. Andel av startande i varje klass.'));
  return intro+`<div class="grid2">${pacePlot}${retention}${flow}${dnf}</div>`+
    hint('Klasserna följer tidtagarens dam- och herrindelning. Ålder ingår inte i den publicerade analysen.');
}

export function clubPanel(e){
  if(!e.clubs.length)return '';
  if(e.clubs.length===1)return title('Klubbstatistik')+hint(e.label+' · '+e.year+'. En förening har minst fem målgångar.')+clubResults(e,e.clubs);
  return title('Klubbjämförelse')+hint(e.label+' · '+e.year+'. Grupper med minst fem målgångar. Alla klasser ingår. Föreningsnamnen följer deltagarnas egna uppgifter.')+
    `<div class="controls"><label class="grow">Sök förening<input id="clubQuery" type="search" placeholder="Klubbnamn"></label></div>
    <div class="line" id="clubs">${e.clubs.map(([name],i)=>`<label><input type="checkbox" value="${i}" ${i<4?'checked':''}> ${esc(name)}</label>`).join('')}</div>
    <div aria-live="polite" id="clubResults">${clubResults(e,e.clubs.slice(0,4))}</div>`;
}
export function clubResults(e,teams) {
  if(!teams.length)return hint('Välj en förening för att se statistiken.');
  const max=Math.max(...teams.map(t=>t[2]));
  const bars=teams.map(([s,n,t])=>bar(esc(s),t,max,t+' i mål')).join('');
  return `<div class="grid2">${sub('Antal i mål',bars)}${sub('Tempo och tid',table(['Förening','Poster','I mål','Median','Tempo'],teams.map(([s,n,t,m])=>[esc(s),n,t,tm(m),pace(m,e.km)])))}</div>`;
}

export function savedPanel(rows,chosen){
  if(!rows.length)return '';
  const sorted=[...rows].sort((a,b)=>a.year-b.year||a.t-b.t);
  return title('Sparade lopp')+hint('Du har själv valt dessa resultat. Lopp med samma namn på löparen kan tillhöra olika personer.')+
    table(['Resultat','År','Distans','Sluttid','Tempo','Klassplats','Andel i mål','Val','Sparat'],sorted.map(r=>[
      link(r),r.year,r.label,r.t?tm(r.t):resultText[r.status],pace(r.t,r.family===1?160.9344:parseInt(r.label)),r.rank,r.t?fmt(r.percent)+' %':'–',
      r.t?btn('pick',chosen.includes(r)?'Ta bort':'Välj',r.id,chosen.includes(r)?'chosen':''):'–',btn('save','Glöm',r.id,'link')]))+
    hint('Andel i mål visar hur många som nått mål vid den här tiden i respektive lopp. Endast sparade resultat för vald distansfamilj visas.');
}
