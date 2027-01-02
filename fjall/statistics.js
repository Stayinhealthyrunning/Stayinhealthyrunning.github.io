import {tm,fmt,pct,pace,signed,rank,q,mean,field,finished,resultText,match,byTime} from './field.js?v=trail7';
import {esc,table,hint,sub,badge,plot,splitsPlot,ticks,range,distribution,bar,routePlot,height} from './charts.js?v=fjall2';
import {btn,title,kpi,link,sexText,info} from './panels.js?v=help8';
const col=['#2261c0','#a32f87','#007552'];
const sexSelect=(name,sex)=>`<select aria-label="Välj klass" id="${name}">${['','K','M'].map(s=>`<option value="${s}" ${sex===s?'selected':''}>${sexText(s)}</option>`).join('')}</select>`;
const tickValues=(values,labels)=>values.map((v,i)=>[0,Math.floor(values.length/2),values.length-1].includes(i)?labels(i):null);
export function overview(e,sex) {
  const f=field(e,sex),{times:ts,fin}=f;
  const n=ts.length;
  const intro=`<div class="sectionTop"><h2>Vad hände i loppet?</h2><div class="line">${e.openClass?'':sexSelect('sex',sex)}${info('distribution','sluttider')}</div></div>`+
    hint(`${e.label} · ${e.year} · ${n} i mål. ${e.openClass?'Källan saknar fullständig klassindelning. Placeringarna gäller hela urvalet.':'Klassvalet gäller statistiken, delsträckorna och historiken. Faktakorten visar båda klasserna i urvalet.'}`);
  const status=sub('Start och målgång',bar('Fullföljde',n,f.rows.length,n)+bar('Bröt loppet',f.dnf,f.rows.length,f.dnf,'amber')+bar('Ej start',f.dns,f.rows.length,f.dns,'grey')+hint(pct(n,f.start)+' av de startande nådde mål.'));
  const groups=['K','M'].map(s=>field(e,s));
  const classRows=groups.map((g,i)=>[sexText(['K','M'][i]),g.start,g.fin.length,g.dnf,pct(g.fin.length,g.start),g.fin.length>=5?tm(g.median):'–',g.fin.length>=5?tm(g.mean):'–']);
  const classes=sub('Klasser och kön',table(['Klass','Start','Mål','Bröt','Andel i mål','Median','Medel'],classRows)+hint('Klass enligt tidtagarens indelning. Median och medel visas från fem målgångar.'));
  const podium=groups.map((g,i)=>sub('Pallplatser · '+sexText(['K','M'][i]),table(['Plats','Löpare','Tid','Till ettan'],g.fin.filter(r=>r.rank<=3).sort((a,b)=>a.rank-b.rank).map(r=>[r.rank,link(r),tm(r.t),signed(r.t-g.times[0])])))).join('');
  const wrapper=`<div class="grid2">${status}${e.openClass?sub('Pallplatser totalt',table(['Plats','Löpare','Tid'],fin.filter(r=>r.total<=3).map(r=>[r.total,link(r),tm(r.t)]))):classes+podium}</div>`;
  if(n<5)return intro+wrapper+hint('Minst fem målgångar behövs för fördelningen. Välj hela fältet för att se fler mått.');
  const quant=[.1,.25,.5,.75,.9].filter(p=>n>=(p===.5?5:p===.25||p===.75?10:20));

  const progression=Array.from({length:101},(_,i)=>ts.filter(t=>t<=ts[0]+(ts.at(-1)-ts[0])*i/100).length*100/n);
  const rankLab=sub('Tid mot placering',plot([{values:ts}],tickValues(ts,i=>String(i+1)),tm,'Sluttid i sorterad ordning')+
    hint('Välj en rad i resultatlistan. Lika tider ger samma beräknade placering.')+range('place',1,n,Math.ceil(n/2),'Välj position i den sorterade resultatlistan')+'<output class="readout" id="placeText"></output>');
  const goal=sub('Vad räcker tiden till?',hint('Skriv en måltid för att se hur många som var snabbare.')+`<div class="line"><input class="time" aria-label="Måltid för placering" id="testTime" value="${tm(f.median)}">${btn('testTime','Visa placering','','solid')}</div><output id="testResult" class="readout"></output>`);
  const quantiles=sub('Percentiler och målgång',`<div class="thresholds">${quant.map(p=>btn('quant',`<span>P${p*100}</span><b>${tm(q(ts,p))}</b>`,Math.round(q(ts,p)))).join('')}</div>`+hint('P50 är medianen. Välj en tidsgräns för att se placeringen.'));
  const tight=fin.slice(1).map((r,i)=>[fin[i],r]).sort(([a,b],[c,d])=>b.t-a.t-(d.t-c.t))[0];
  const medianRunner=fin.reduce((a,b)=>Math.abs(a.t-f.median)<Math.abs(b.t-f.median)?a:b);
  const differences=sub('Prestationer som sticker ut',`<p>${link(fin[0])} var först i mål på <b>${tm(ts[0])}</b>. ${link(medianRunner)} låg närmast medianen.</p><p>Tätaste målgången var mellan ${link(tight[0])} och ${link(tight[1])} med <b>${fmt(tight[1].t-tight[0].t)} sekunder</b> emellan.</p>`);
  return intro+
    `<div class="metrics">${kpi('Medeltid',tm(f.mean),pace(f.mean,e.km))}${kpi('Median',tm(f.median),pace(f.median,e.km))}${kpi('Mittenhälftens spridning',n>=10?tm(q(ts,.75)-q(ts,.25)):'–','P75 minus P25') }${kpi('Från första till sista',tm(ts.at(-1)-ts[0]),n+' målgångar')}</div>
    <div class="grid2">${sub('När gick fältet i mål?',distribution(ts)+hint('Välj en stapel för att se målgångarna i resultatdatabasen.'))}
    ${sub('Loppets puls',plot([{values:progression}],tickValues(progression,i=>tm(ts[0]+(ts.at(-1)-ts[0])*i/100)),v=>fmt(v,0)+' %','Andel av alla målgångar över tid',{zero:true})+hint('Andelen av alla fullföljande som vid varje tidpunkt hade nått mål.'))}
    ${rankLab}${goal}${quantiles}${differences}</div>`+wrapper;
}
export function timeStatus(f,t) {
  if(!t)return 'Skriv en tid som 6:45:00 eller 64500.';
  const ahead=f.times.filter(x=>x<t).length,tied=f.times.filter(x=>x===t).length;
  return `${tm(t)} hade gett ${tied?'delad ':''}plats ${ahead+1}. ${ahead} av ${f.fin.length} var snabbare. ${tied?tied+' hade exakt samma tid.':''}`;
}
export function segmentLab(e,sex,chosen,speed){
  const f=field(e,sex);
  const head=title('Delsträckelabbet','segments');
  if(!e.measured)return head+hint('Bara sluttiderna har kunnat verifieras i den här listan. Ingen delsträcka har beräknats.');
  const l=f.legs[chosen]||f.legs[0];
  const coverage=sub('Hur många har en mellantid?',hint('Av '+f.fin.length+' i mål har '+f.complete.length+' tider vid alla kontroller. En saknad tid påverkar de två angränsande delsträckorna. Sluttiden räknas fortfarande.')+
    table(['Kontroll','Med tid','Utan tid','Täckning'],f.stations.slice(1,-1).map(s=>[s.name,s.times.length,f.fin.length-s.times.length,pct(s.times.length,f.fin.length)])));
  const chooser=`<div class="line"><label>Delsträcka <select id="segmentIndex">${f.legs.map(s=>`<option value="${s.i}" ${s.i===l.i?'selected':''}>${s.name} · ${fmt(s.km,3)} km</option>`).join('')}</select></label>
    <label>Enhet <select id="speedUnit"><option>min/km</option><option ${speed?'selected':''}>km/h</option></select></label></div>`;
  const pick=`<div class="metrics">${kpi('Sträcka',fmt(l.km,3)+' km','Nominellt') }${kpi('Median',l.values.length>=5?tm(l.median):'–',l.values.length+' delsträckstider') }
    ${kpi('Medianfart',l.values.length>=5?pace(l.median,l.km,speed):'–') }${kpi('Mittenhälftens spridning',l.values.length>=10?tm(l.iqr):'–','P75 minus P25')}</div>`;
  const top=(l,title)=>sub(title,table(['Löpare','Deltid','Fart','I mål'],l.participants.slice(0,5).map(r=>[link(r),tm(r.seg[l.i]),pace(r.seg[l.i],l.km,speed),tm(r.t)])));
  const segments=sub('Delsträckornas karaktär',table(['Delsträcka','Km','Antal','Median','Fart','Spridning','Fartindex'],f.legs.map(s=>[btn('leg',s.name,s.i,'link'),fmt(s.km,3),s.values.length,
    s.values.length>=5?tm(s.median):'–',s.values.length>=5?pace(s.median,s.km,speed):'–',s.values.length>=10?tm(s.iqr):'–',s.values.length>=5?fmt(s.relative)+' %':'–']))+
    hint('Fartindex är medianen av löparnas fart i förhållande till egen snittfart. Under 100 % betyder att de sprang långsammare här. Längderna bygger på tidtagarens kontrollavstånd och distansens nominella längd.'));
  const tableRank=sub('Placeringsexpressen',l.i===0?hint('Det finns ingen inbördes placering vid start. Välj en senare delsträcka för att se avancemang.'):
    !l.gains.some(g=>g.gain>0)?hint('Inga registrerade avancemang bland fullföljande med båda tiderna.'):
    table(['Löpare','Före','Efter','Vinst'],l.gains.filter(g=>g.gain>0).slice(0,5).map(({r,gain,start,end})=>[link(r),start,end,(gain>0?'+':'')+gain]))+hint('Jämförelsen använder samma '+l.participants.length+' fullföljande med tid vid båda kontrollerna.'));
  const dnf=sub('Sista passering före avbrott',f.stations.slice(0,-1).map((s,i)=>bar(i?s.name:'Ingen passering',s.lastDNF,f.dnf,s.lastDNF,'amber')).join('')+hint('Sista kända kontroll för de '+f.dnf+' som bröt. Exakt plats för avbrottet är okänd.'));
  const cover=sub('Fältet genom loppet',table(['Kontroll','Registrerade tider','Median för fullföljande','P25–P75'],f.stations.slice(1).map(s=>[s.name,s.count,s.times.length>=5?tm(s.median):'–',s.times.length>=10?tm(q(s.times,.25))+' – '+tm(q(s.times,.75)):'–'])));
  const groups=['K','M',''].map(s=>field(e,s));
  const grid=sub('Klasser × delsträckor',table(['Delsträcka','Kvinnor','Män','Hela fältet'],f.legs.map((l,i)=>[l.name,...groups.map(g=>{
    const a=g.legs[i];
    return a.values.length<5?'–':`<span class="heat" style="--intensity:${Math.min(.85,Math.max(0,1.3-a.median/groups[2].legs[i].median))}">${tm(a.median)} · ${fmt(100*a.median/groups[2].legs[i].median,0)} %</span>`;
  })]))+hint('Mediantid och andel av hela fältets mediantid. Mörkare grönt motsvarar kortare tid. Minst fem observationer per grupp.'));
  const changing=f.legs.slice(1).flatMap(l=>l.gains.slice(0,1).map(g=>({...g,l}))).sort((a,b)=>b.gain-a.gain)[0];
  const strongest=[...f.legs].filter(s=>s.values.length>=5).sort((a,b)=>a.relative-b.relative)[0];
  return head+hint(sexText(sex)+' · '+e.label+' '+e.year+'. Delsträckstiderna gäller fullföljande med två intilliggande mätningar.')+chooser+pick+
    (l.values.length*2<f.fin.length?hint('Färre än hälften av de fullföljande har båda tiderna. Tolka jämförelsen för denna delsträcka med försiktighet.'):'')+
    `<div class="grid2">${top(l,'Snabbast på vald delsträcka')}${tableRank}</div>${coverage}${segments}
    ${strongest?`<p class="insight">Lägst fart i förhållande till loppets snitt hade fältet på <b>${strongest.name}</b> (${fmt(strongest.relative)} %). ${changing?.gain>0?link(changing.r)+' tog '+changing.gain+' placeringar på '+changing.l.name+'.':''}</p>`:''}
    <div class="grid2">${top(f.legs.at(-1),'Snabbast på sista delsträckan')}${dnf}${cover}${grid}</div>`;
}
export function courseDetail(e) {
  if(!e.track)return title('Banan i detalj')+hint('Ingen verifierad höjdprofil kunde läsas för denna bana. Resultat och mellantider kan fortfarande analyseras.');
  const track=e.track,{dm,step}=track.profile;
  const ups=dm.slice(1).reduce((sum,v,i)=>sum+Math.max(0,v-dm[i]),0)/10;
  return title('Banan i detalj','course')+hint('Dra i höjdprofilen för att följa positionen på referensspåret. Välj kartduell för att följa löparna i terrängen.')+
    `<div class="gridCourse"><div class="route">${routePlot(track)}<span>GPX ${track.year} · Ortofoto © Lantmäteriet</span></div><div>
    <div class="metrics thin">${kpi('GPX-längd',fmt(track.length/1000,2)+' km') }${kpi('Höjdintervall',Math.round(Math.min(...dm)/10)+'–'+Math.round(Math.max(...dm)/10)+' m') }${kpi('Beräknad stigning','≈ '+fmt(track.summary[2],0)+' m')}</div>
    ${height(track)}<output id="altitude" class="readout"></output>
    ${hint('Höjdmodellen har samplats var tionde meter. Stigningen beräknas ur en utjämnad profil. '+(track.official&&e.year===2026?'Banlinjen följer arrangörens GPX för 2026.':'GPX-spåret är en referens och sträckningen kan skilja sig från valt tävlingsår.'))}
    <div class="line"><a href="#map-duel">Kartduell med egna val</a></div>
    </div></div>`;
}
export function history(editions,e,sex) {
  const entries=editions.filter(o=>o.family===e.family).sort((a,b)=>a.year-b.year);
  const years=entries.map(o=>o.year);
  const fields=entries.map(o=>field(o,sex));
  const max=Math.max(...fields.map(f=>f.start));
  const volumes=sub('Deltagande och målgång',fields.map((g,i)=>`<div class="barRow"><span>${btn('openEdition',years[i],entries[i].key,'link')}</span><div style="width:${g.start/max*100}%;background:#fbcd8d"><i style="width:${100*g.fin.length/Math.max(1,g.start)}%"></i></div><b>${g.fin.length} / ${g.start}</b></div>`).join('')+hint('Grönt visar målgångar och orange visar brutna lopp. Välj år för att öppna upplagan.'));
  const gender=sub('Deltagande per klass',plot(['K','M'].map((s,i)=>({values:entries.map(x=>field(x,s).start),color:col[i]})),years,n=>fmt(n,0),'Antal startande per år och klass',{zero:true})+hint('<b class="blue">Kvinnor</b> och <b class="purple">män</b> som startade respektive år.'));
  const versions=table(['År','Distans','Start','I mål','Andel','Bröt','Ej start','Median','Kontrolltider'],entries.map((o,i)=>{
    const g=fields[i];
    return [btn('openEdition',o.year,o.key,'link'),o.label,g.start,g.fin.length,pct(g.fin.length,g.start),g.dnf,g.dns,g.fin.length>=5?tm(g.median):'–',g.stations.slice(1,-1).reduce((n,s)=>n+s.count,0)];
  }));

  const index=entries.indexOf(e);
  return title('Loppet genom åren','history')+hint('Statistik för '+sexText(sex).toLowerCase()+'. Distansnamnet följer den officiella listan för respektive år.')+
    `<div class="grid2">${volumes}${entries.some(x=>x.openClass)?'':gender}</div><h3>Årets profil och banversioner</h3>${versions}
    <p class="insight">${e.year} hade ${fields[index].start} startande. ${fields[index].start===max?'Det är den största startgruppen i urvalet.':'Flest startade '+years[fields.findIndex(g=>g.start===max)]+' ('+max+').'} Bansträckningen kan skilja sig mellan år. Ingen rekordserie för samma bana har fastställts.</p>
    <div class="grid2">${sub('Mediantid per år',plot([{values:fields.map(g=>g.fin.length>=5?g.median:null)}],years,tm,'Medianen av respektive års målgångar')+hint('Distans och sträckning kan ha ändrats. Tiderna gäller varje år för sig.'))}${sub('Fullföljande per år',plot([{values:fields.map(g=>g.start?100*g.fin.length/g.start:null)}],years,t=>fmt(t,0)+' %','Andel av de startande som nådde mål',{zero:true})+hint('Andelen kan påverkas av väder, banversion och vilka som startade.'))}</div>
    <details><summary>Alla ${editions.length} resultatlistor</summary><div class="archive">${[...new Set(editions.map(o=>o.year))].map(y=>`<div class="season"><strong>${y}</strong>${editions.filter(d=>d.year===y).sort((a,b)=>b.family-a.family).map(d=>btn('openEdition',d.label+' · '+(Array.isArray(d.rows)?d.rows.length:d.rows),d.key,d===e?'chosen':'')).join('')}</div>`).join('')}</div></details>`;
}
