import {podium,displayName,tm,fmt,pct,pace,signed,rank,q,mean,field,finished,resultText,match,byTime} from './field.js?v=trail7';
import {routePlot,esc,table,hint,sub,badge,plot,splitsPlot,ticks,range,distribution,bar} from './charts.js?v=fjall2';

export const btn=(action,text,value='',cls='')=>`<button type="button" class="${cls}" data-action="${action}" data-value="${esc(value)}">${text}</button>`;
export const info=(id,label)=>`<button class="info" data-help="${id}" aria-label="Om ${esc(label)}"><span>i</span></button>`;
export const title=(t,id)=>`<div class="sectionTop"><h2>${t}</h2>${id?info(id,t):''}</div>`;
const personName=r=>esc(displayName(r));
export const link=r=>btn('profile',personName(r),r.id,'link');
export const kpi=(name,value,note='')=>`<div class="metric"><span>${name}</span><b>${value}</b><small>${note}</small></div>`;
export const sexText=s=>s==='K'?'Kvinnor':s==='M'?'Män':s==='X'?'Ej angiven':'Hela fältet';
const status=r=>r.t?tm(r.t):resultText[r.status];
const label=(r,y=true)=>personName(r)+(y?' · '+r.year:'');
export function facts(e) {
  const f=field(e);
  const c=(t,v,n,help,cls='')=>`<article class="fact"><h3>${t}${info(help,t)}</h3><strong class="${cls}">${v}</strong><small>${n}</small></article>`;
  const times=['K','M'].map(s=>field(e,s));
  const pair=key=>times.map((f,i)=>['K','M'][i]+' '+(f.fin.length>=5?tm(f[key]):'–')).join(' · ');
  return c('Startande',f.start,`${f.dns} startade inte`,'starters')+
    c('Fullföljde',f.fin.length,pct(f.fin.length,f.start)+' av startande','finishers','positive')+
    c('Bröt loppet',f.dnf,pct(f.dnf,f.start)+' av startande','dnf','dnf')+
    c('Median totalt',tm(f.median),e.openClass?'Medel '+tm(f.mean):'<b>Median per klass</b><br>'+pair('median')+'<br><b>Medel per klass</b><br>'+pair('mean'),'median','groupTime')+
    c('Snabbast',tm(f.times[0]),e.openClass?'Hela fältet':times.map((g,i)=>['K','M'][i]+' '+tm(g.times[0])).join('<br>'),'fastest');
}
export function searchContent(list,chosen,saved) {
  if(!list.length)return hint('Inget resultat matchar. Prova en del av namnet, en annan tid eller alla år.');
  return `<ul class="shortlist">${list.map(r=>`<li><div>${btn('profile',label(r),r.id,'runnerName')}<small>${r.t?(r.sex==='X'?'Plats '+r.total:'Klass '+r.rank+' · totalt '+r.total):resultText[r.status]}</small></div><b>${status(r)}</b><div class="mini">${btn('save',saved.includes(r.id)?'★':'☆',r.id,'star')}${r.t?btn('pick',chosen.includes(r)?'Ta bort':'Välj',r.id,chosen.includes(r)?'chosen':''):""}</div></li>`).join('')}</ul>`;
}
export function profile(e,r,saved,selected) {
  const f=field(e),group=field(e,r.sex);
  const legRows=f.legs.map(({i,km,to,median,values,participants,retention})=>{
    const v=r.seg[i],t=r.pass[i+1];
    return [to.name,t&&r.t&&e.track?btn('watch',tm(t),r.id+':'+t,'link'):tm(t),t?rank(t,to.all)+' / '+to.all.length:'–',tm(v),pace(v,km),
       v&&values.length>=5?signed(v-median):'–',v&&r.t?fmt(retention(r))+' %':'–'];
  });
  const rel=f.legs.filter(l=>r.seg[l.i]&&l.values.length>=5).sort((a,b)=>r.seg[a.i]/a.median-r.seg[b.i]/b.median);
  const best=e.measured?rel[0]:null;
  const tag=r.t?'Sluttid':resultText[r.status];
  const notes=r.t?`${r.t===f.median?'Exakt på medianen':tm(Math.abs(r.t-f.median))+(r.t<f.median?' före':' efter')+' medianen'}. ${best?'Starkaste delsträckan mot fältets median var <b>'+best.name+'</b> ('+signed(r.seg[best.i]-best.median)+').':''}`:
    r.last>0?'Sista registrerade passering var '+e.stops[r.last]+' efter '+tm(r.pass[r.last])+'. Exakt plats för avbrottet är okänd.':r.status==='DNS'?'Ingen start registrerad.':'Inga registrerade mellantider för det här avbrottet.';
  const graph=e.measured&&r.last>0?`<div class="grid2">${sub('Tid från start',splitsPlot(e,[r,{pass:f.stations.map(s=>s.median)}],'pass',tm,true)+hint('<b class="c1">'+personName(r)+'</b> och <b class="c2">medianen för målgångar</b> vid varje kontroll.'))}
  ${sub('Placering vid passering',plot([{values:r.pass.map((t,i)=>i&&t?-rank(t,f.stations[i].all):null),color:'#2261c0'}],ticks(e),x=>'#'+Math.abs(Math.round(x)),'Beräknad placering vid varje registrerad passage')+hint('Lägre placeringstal ligger högre i diagrammet. Endast registrerade tider räknas. Antalet kan variera mellan kontrollerna.'))}</div>`:'';
  return `<div class="sectionTop"><div><div class="kicker">Löparanalys · ${r.label} · ${r.year}</div><h2 tabindex="-1" id="runnerTitle">${personName(r)} · ${sexText(r.sex)}</h2></div>
    <div class="line">${btn('shareProfile','Dela resultat',r.id)}${btn('save',saved.includes(r.id)?'★ Sparad':'☆ Spara',r.id)}${r.t?btn('pick',selected.includes(r)?'Ta bort ur jämförelsen':'Välj för jämförelse',r.id)+(e.track?btn('watch','Följ i 3D',r.id+':0','solid'):''):''}${btn('closeProfile','Stäng')}</div></div>
    <div class="metrics">${kpi(tag,tm(r.t),pace(r.t,e.km))}${kpi('Totalt',r.t?r.total+' / '+f.fin.length:'–','Beräknad placering')}${r.sex==='X'?'':kpi('Klass',r.t?r.rank+' / '+group.fin.length:'–','Inom urvalet')}${kpi('Andel i mål',r.t?fmt(r.percent)+' %':'–','Vid samma tid eller tidigare')}</div>
    <p class="insight">${notes}</p><p class="hint">Resultatkod ${r.code} · <a href="mailto:stefan.stebe3@gmail.com?subject=${encodeURIComponent(e.title+' – dölj eller rätta resultat '+r.year+' '+r.label+' '+r.code)}">Begär att få resultatet dolt eller rättat</a> · <a href="https://www.loppanalys.se/integritet/">Dina rättigheter</a></p>${graph}${r.t&&e.measured&&e.track&&!r.complete?hint('Minst en kontrolltid saknas. I uppspelningen fördelas tiden jämnt mellan de registrerade punkterna.'):''}
    ${e.measured&&r.last>0?table(['Kontroll','Passering','Plats','Deltid','Tempo','Mot median','Fartindex'],legRows)+hint((r.t?(e.track?'Välj en passering för att gå till den i 3D. ':'')+'Fartindex 100 % motsvarar löparens egen snittfart.':'Placering gäller samtliga registrerade passeringar. Fartindex kräver målgång.')):''}`;
}
function comparePlots(e,a,b){
  const f=field(e),duo=[a,b],colors=['#ba4329','#186a9e'];
  const series=values=>duo.map((r,i)=>({values:values(r),color:colors[i]}));
  const legend=hint('<b class="c1">'+personName(a)+'</b> och <b class="c2">'+personName(b)+'</b> · '+e.label+' '+e.year);
  const position=plot(series(r=>r.pass.map((t,i)=>i&&t?-rank(t,f.stations[i].all):null)),ticks(e),x=>'#'+Math.abs(Math.round(x)),'Placering vid varje kontroll');
  const relative=plot(series(r=>[null,...f.legs.map(l=>r.seg[l.i]&&l.values.length>=5?100*(1-r.seg[l.i]/l.median):null)]),ticks(e),v=>fmt(v)+' %','Tidsvinst mot medianen vid varje delsträckas slut',{zero:true});
  const legs=match(a,b).seg;
  const won=legs.filter(t=>t!=null&&t<0).length,lost=legs.filter(t=>t!=null&&t>0).length;
  const count=legs.filter(Number.isFinite).length;
  const best=legs.reduce((acc,t,i)=>t==null||Math.abs(t)<=Math.abs(acc?.t??0)?acc:{t,i},null);
  const story=best?`Störst skillnad var det på ${f.legs[best.i].name}, där ${best.t<0?personName(a):personName(b)} var ${tm(Math.abs(best.t))} snabbare. `+(e.track?btn('seek','Visa på kartan','0:'+a.pass[best.i],'link'):''):'';
  return `<div class="grid2">${sub('Placering genom loppet',position+legend+hint('Beräknad totalplats bland alla med en tid vid varje kontroll.'))}
    ${sub('Tempo mot fältet',relative+legend+hint('Över noll innebär kortare tid än medianen bland fullföljande på delsträckan.'))}</div>`+
    (count?`<h3>Segmentduellen</h3><div class="insight">Av ${count} jämförbara delsträckor vann ${personName(a)} ${won} och ${personName(b)} ${lost}. ${count-won-lost?count-won-lost+' slutade lika. ':''}${story}</div>`:hint('Inga kompletta gemensamma delsträckor.'));
}
function byEdition(people,events){
  return '<div class="grid2">'+people.map(r=>{
    const e=events[r.key],f=field(e);
    const rows=f.legs.map(({to,i,km,values,median})=>[to.name,!e.track?tm(r.pass[i+1]):r.pass[i+1]?btn('watch',tm(r.pass[i+1]),r.id+':'+r.pass[i+1],'link'):'–',pace(r.seg[i],km),
      r.seg[i]&&values.length>=5?signed(r.seg[i]-median):'–']);
    return sub(label(r)+' · '+r.label,table(['Kontroll','Passering','Tempo','Mot median'],rows)+hint('Medianen gäller den egna upplagans delsträcka.')+(e.track?btn('watch','Följ i 3D',r.id+':0'):''));
  }).join('')+'</div>';
}
export function comparison(e,selected,events) {
  const [a,b]=selected,manualTrack=e.track;
  const choices=selected.map((r,i)=>`<div class="pick">${badge(i)}<div>${btn('profile',label(r),r.id,'link')}<small>${r.label} · ${tm(r.t)}</small></div>${i?btn('first','Gör till första löpare',r.id,'promote'):''}${btn('pick','×',r.id,'remove')}</div>`).join('');
  let body=hint('Välj två målgångar för att jämföra. Du kan välja upp till fem för kartduellen.');
  if(a&&b){
    const same=match(a,b),ea=events[a.key],eb=events[b.key];
    if(same)e=ea;
    const head=`<div class="metrics">${[a,b].map((r,i)=>kpi(label(r),tm(r.t),'Totalt '+r.total+' av '+events[r.key].fin.length+' · klass '+r.rank)).join('')}
      ${same?kpi('Skillnad i mål',tm(Math.abs(same.gap)),same.gap===0?'Samma tid':label(same.gap<0?a:b,false)+' först'):kpi('Andel i mål',fmt(a.percent)+' / '+fmt(b.percent)+' %','I respektive upplaga')}
      ${kpi('Snittempo',pace(a.t,ea.km).replace(' /km','')+' / '+pace(b.t,eb.km).replace(' /km',''),'Minuter per nominell km')}</div>`;
    const gap=same&&e.measured?same.pass.slice(1):[];
    const nonNull=gap.filter(t=>t!==null&&t!==0);
    const changes=nonNull.slice(1).filter((v,i)=>Math.sign(v)!==Math.sign(nonNull[i])).length;
    const duel=gap.length?`<div class="grid2">${sub('Tid från start',splitsPlot(e,[a,b],'pass',tm,true)+hint('Kilometer enligt kontrollnamnen. Mål avser officiell sluttid.'))}
      ${sub('Tidslucka vid kontrollerna',plot([{values:same.pass,color:'#12684e'}],ticks(e),signed,'Tid för första löparen minus tid för andra löparen',{zero:true})+hint(`Minus betyder att ${personName(a)} är före. Ledningen växlade ${changes} gånger mellan gemensamma mätpunkter.`))}</div>
      ${comparePlots(e,a,b)}
      ${table(['Kontroll',personName(a),personName(b),'Lucka','Deltid 1','Deltid 2','Skillnad','Mot median 1 / 2'],field(e).legs.map(({i,to,median,values})=>{
         const t1=a.pass[i+1],t2=b.pass[i+1];
         return [to.name,...[a,b].map((r,k)=>!e.track?tm(r.pass[i+1]):r.pass[i+1]?btn('seek',tm(r.pass[i+1]),k+':'+r.pass[i+1],'link'):'–'),signed(same.pass[i+1]),tm(a.seg[i]),tm(b.seg[i]),signed(same.seg[i]),[a,b].map(r=>r.seg[i]&&values.length>=5?signed(r.seg[i]-median):'–').join(' / ')];
      }))}`:'';
    body=head+(same?duel+`<div class="actions">${(e.track?btn('pair','Spela jämförelsen i 3D','','solid'):'')}${btn('swap','Byt ordning')}</div>`:hint('Olika upplagor visas sida vid sida. En gemensam banversion är inte verifierad. Därför räknas inga tidsluckor mellan åren.')+byEdition([a,b],events));
  }
  return title('Jämför två lopp','duel')+hint('De två första valen jämförs här. Övriga följer med på kartan när de tillhör samma upplaga.')+
    `<div class="selections">${choices}</div><div class="line chooseBtns">${selected.length?btn('clear','Rensa val'):''}<a href="#runner-finder">Välj löpare</a></div>${body}
    <details class="manual"><summary>Jämför två egna sluttider</summary><div class="line"><label>Tid A <input class="time" placeholder="6:45:00" id="ownA"></label><label>Tid B <input class="time" placeholder="7:00:00" id="ownB"></label>${btn('manual','Räkna ut')}${(manualTrack?btn('manualMap','Spela egna tider i 3D'):'')}</div><output id="ownDiff"></output></details>`;
}
export function podiumButtons(e){
  if(!e.track)return '';
  const buttons=[['M','herrar'],['K','damer']].map(([sex,label])=>{
    const rows=podium(e,sex);
    if(!rows.length)return '';
    return btn('podium',rows.length===3?'Topp 3 '+label:'Visa '+label+' ('+rows.length+')',e.key+':'+sex,'solid');
  }).join('');
  return '<div class="podium"><strong>Kartduell · '+e.label+' · '+e.year+'</strong><div class="actions">'+buttons+'</div></div>';
}
export function duelPanel(e,selected){
  if(!e.track)return title('Kartduell i 3D','map')+hint(e.label+' · '+e.year+'. Ett matchande referensspår saknas. Välj en annan distans för 3D.');
  const valid=selected.length>=1&&selected.every(r=>r.key===e.key);
  return `<div class="raceMap"><div>${title('Kartduell i 3D','map')}
    <p><b>${e.label} · ${e.year}</b> · Följ en till fem löpare i samma upplaga. ${e.measured?'Tiderna kommer från tidtagaren. Mellan registrerade passeringar uppskattas läget.':'Endast sluttider finns. Rörelsen visas med jämn fart.'}</p>
    <p class="note">${+e.track.year!==e.year?'<strong>Annan banversion än resultatåret.</strong> ':''}${e.track.official&&e.year===2026?'Officiell bana':'Referensspår'} från ${e.track.year} · ${fmt(e.track.length/1000,2)} km enligt GPX. Kontrollerna placeras efter andel av loppet. Läget är uppskattat och kan avvika från tävlingsbanan.</p>
    <div class="legend">${selected.map((r,i)=>`<span>${badge(i)} ${personName(r)} · ${r.year}</span>`).join('')}</div>
    <div class="actions"><label>Kamera<select id="camera"><option value="flight">Helikopter</option><option value="chase">Följvy</option><option value="map">Kartföljning</option></select></label>
    <label>Uppspelning<select id="duration"><option value="0">30×</option>${[30,60,120,180].map(n=>`<option value="${n}">${n} sekunder</option>`).join('')}</select></label>
    ${valid?btn('duel',selected.length===1?'Följ i 3D':'Öppna kartduell','','gold'):''}<a href="#runner-finder">Välj löpare själv</a></div>
    ${podiumButtons(e)}
    ${valid||!selected.length?'':hint('Kartduell kräver samma år och distans för alla val. Resultat från olika år kan jämföras i tabellen.')}</div>
    <div class="routePoster">${routePlot(e.track,true)}<span>${e.area} · Ortofoto © Lantmäteriet</span></div></div>`;
}
