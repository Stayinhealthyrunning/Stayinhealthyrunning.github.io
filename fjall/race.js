import {distanceDuel} from './split-replay.js?v=trail7';
let referenceTracks={};
import {resultsFor} from './provider.js';
const trail=['sand','eco','harno','hoga','black','kulla'].includes(document.body.dataset.area);
const getTracks=async()=>trail?{}:(await import('./local.js?v=idre26')).getTracks();
import {lists,course} from './event.js?v=trail7';
import {seconds,time,compare} from './metrics.js';
import {tm,fmt,pct,pace,signed,rank,q,mean,field,finished,resultText,edition,podium,strategy,byTime,searchKeys,displayName} from './field.js?v=trail7';
import {esc,table,hint,sub,bar} from './charts.js?v=fjall2';
import {btn,title,kpi,link,sexText,info,facts,searchContent,profile,comparison,podiumButtons,duelPanel} from './panels.js?v=trail7';
import {overview,timeStatus,segmentLab,courseDetail,history as historyPanel} from './statistics.js?v=trail7';
import {stretch,highlights,classes,clubPanel,clubResults,savedPanel} from './insights.js?v=fjall2';
let from=0,to=1,sortBy='time',expanded=false,highlightMode=0;
const $=id=>document.getElementById(id);
const years=[...new Set(lists.map(m=>m.year))];
const defaultKey=lists[0].year+'-'+lists[0].family;
const byId=new Map(),events={};
let active,editions,chosen=[],person=null,sex='',segment=1,unit=false,filterBin,registerPage=0;
let saved=[],favs=false,timer,plan;
try{saved=JSON.parse(localStorage.getItem(document.body.dataset.area+'-resultat-v1')||'[]');if(!Array.isArray(saved))saved=[]}catch{}
const context=e=>e.label+' · '+e.year;
const stage=document.body.dataset.area;
const publishers={harno:'Härnö Trail',black:'Black River Run',kulla:'Kullamannen',hoga:'Neptron'};
const provider=e=>publishers[stage]||(e.provider==='rr'?'RACE RESULT':'EQ Timing');
const source=e=>publishers[stage]?'../#official-results':e.provider==='rr'?'https://my.raceresult.com/'+e.source+'/results':'https://live.eqtiming.com/'+e.source;
const options=(list,selected)=>list.map(([value,text])=>`<option value="${esc(value)}" ${selected===value?'selected':''}>${esc(text)}</option>`).join('');
const yearOptions=years.map(v=>[v,v]);
const sexOptions=[['','Alla klasser'],['K','Kvinnor'],['M','Män']];
const notice=t=>{clearTimeout(timer);$('feedback').textContent=t;timer=setTimeout(()=>$('feedback').textContent='',3500)};
const scroll=id=>$(id)?.scrollIntoView({block:'start'});
const currentKeys=()=>chosen.map(r=>r.id);

function writeState(push=false,anchor=location.hash){
  const u=new URL(location.pathname,location.origin);
  u.searchParams.set('ar',active.year);
  u.searchParams.set('distans',lists.find(m=>m.year===active.year&&m.family===active.family).key);
  u.searchParams.set('val',currentKeys().join(',')||'ingen');
  if(person)u.searchParams.set('profil',person.id);
  if($('camera')?.value&&$('camera').value!=='flight')u.searchParams.set('kamera',$('camera').value);
  if(+$('duration')?.value)u.searchParams.set('langd',$('duration').value);
  if(sex)u.searchParams.set('klass',sex);
  u.hash=anchor;
  history[push?'pushState':'replaceState']({},'',u);
}
function requested(){
  const p=new URLSearchParams(location.search);
  const y=Number(p.get('ar')||lists[0].year);
  return lists.find(m=>m.year===y&&m.key===p.get('distans'))||lists.find(m=>m.year===y)||lists[0];
}
function restore(){
  const p=new URLSearchParams(location.search);
  const m=requested();
  active=events[m?m.year+'-'+m.family:defaultKey];
  const allowed=r=>r?.family===active.family;
  chosen=p.has('val')?[...new Set(p.get('val').split(',').map(k=>byId.get(k)).filter(r=>allowed(r)&&r.t))].slice(0,5):[];
  person=byId.get(p.get('profil'));if(!allowed(person))person=null;
  sex=!active.openClass&&['K','M'].includes(p.get('klass'))?p.get('klass'):'';
  resetScope();render();
  if($('camera')&&['chase','flight','map'].includes(p.get('kamera')))$('camera').value=p.get('kamera');
  if($('duration')&&['30','60','120','180'].includes(p.get('langd')))$('duration').value=p.get('langd');
}
function resetScope(){
  segment=active.x.length>3?1:0;from=segment;to=active.x.length-1;sortBy='time';highlightMode=0;expanded=false;filterBin=null;registerPage=0;favs=false;plan=null;
}
function change(key,anchor='race-header'){
  if(!events[key])return;
  if(!Array.isArray(events[key].rows)){
    const meta=lists.find(m=>m.year+'-'+m.family===key);
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('ar',meta.year);url.searchParams.set('distans',meta.key);
    url.hash=anchor;location.assign(url);return;
  }
  if(active===events[key]){scroll(anchor);return}
  chosen=chosen.filter(r=>r.family===events[key].family);
  active=events[key];person=null;
  resetScope();render();writeState(true,anchor);scroll(anchor);
}
function finder(){
  return title('Hitta din löpare','search')+
    `<div class="finder"><div><div class="controls">
    <label class="grow">Sök resultat<input type="search" id="query" autocomplete="off" placeholder="Namn, sluttid eller plats"></label>
    <label>År<select id="findYear">${options([['','Alla år'],...yearOptions.filter(([y])=>events[y+"-"+active.family])],active.year)}</select></label>
    <label>Klass<select id="findSex">${options(active.openClass?sexOptions.slice(0,1):sexOptions,'')}</select></label></div>
    <div class="between"><span id="matches" aria-live="polite"></span><button id="favorites" aria-pressed="false" data-action="favorites">Sparade</button></div>
    <div id="hits"></div></div>
    <div class="pane quick"><h3>Valda löpare</h3><div id="quick"></div>
    <p class="note">Sök på hela eller delar av ett namn. Välj ”Alla år” för att söka i samma distans genom åren. Klicka på ett namn för att se löparens analys.</p>
    <a target="_blank" rel="noopener noreferrer" href="${source(active)}">${publishers[stage]?'Resultatkällor':'Officiell resultatlista'}</a> · <a href="mailto:stefan.stebe3@gmail.com?subject=Loppanalys">Dölj eller rätta mitt namn</a></div></div>`;
}
function search(){
  const y=+$('findYear').value,s=$('findSex').value,query=$('query').value;
  const results=editions.filter(e=>e.family===active.family&&(!y||e.year===y)).flatMap(e=>e.rows)
    .filter(r=>(!s||r.sex===s)&&(!favs||saved.includes(r.id))&&searchKeys(r,query));
  $('matches').textContent=results.length+(results.length===1?' träff':' träffar')+(results.length>5?' · visar de första fem':'');
  $('favorites').textContent='★ Sparade ('+saved.filter(id=>byId.get(id)?.family===active.family).length+')';
  $('favorites').setAttribute('aria-pressed',String(favs));
  $('hits').innerHTML=searchContent(results.slice(0,5),chosen,saved)+(results.length>5?btn('allHits','Visa alla träffar i resultatdatabasen','','link'):'');
  document.querySelectorAll('.star').forEach(b=>b.setAttribute('aria-label',(saved.includes(b.dataset.value)?'Ta bort sparad ':'Spara ')+displayName(byId.get(b.dataset.value))));
  $('quick').innerHTML=`<div class="pickSummary">${chosen.length?chosen.map(r=>`<div class="between"><b>${link(r)} · ${r.year}</b><span>${tm(r.t)}</span>${btn('pick','×',r.id,'remove')}</div>`).join(''):hint('Välj målgångar från resultatlistan.')}</div>
    <div class="actions">${chosen.length>=2?btn('jump','Jämför','direct-comparison','solid'):''}${!events[chosen[0]?.key]?.track?((trail||document.body.dataset.area==='idre')&&chosen.length&&chosen.every(r=>r.key===chosen[0].key)?btn('jump','Följ loppet','map-duel','solid'):''):chosen.length===1?btn('duel','Följ i 3D','','solid'):chosen.length>=2&&chosen.every(r=>r.key===chosen[0].key)?btn('duel','Kartduell i 3D','','solid'):''}${chosen.length?btn('clear','Rensa','','link'):''}</div>${podiumButtons(active)}`;
  document.querySelectorAll('.remove').forEach(b=>b.setAttribute('aria-label', 'Ta bort '+displayName(byId.get(b.dataset.value))+' från jämförelsen' ));
}
function updatePicks(){
  const prof=$('runner-analysis');
  prof.hidden=!person;
  prof.innerHTML=person?profile(events[person.key],person,saved,chosen):'';
  const manual=$('direct-comparison').querySelector('.manual');
  $('direct-comparison').innerHTML=comparison(active,chosen,events);
  if(manual&&manual.dataset.edition===active.key)$('direct-comparison').querySelector('.manual').replaceWith(manual);
  const ownTimes=$('direct-comparison').querySelector('.manual');if(ownTimes)ownTimes.dataset.edition=active.key;
  const camera=$('camera')?.value,duration=$('duration')?.value;
  const mapEvent=chosen.length>=1&&chosen.every(r=>r.key===chosen[0].key)?events[chosen[0].key]:active;
  if((trail||document.body.dataset.area==='idre')&&!mapEvent.track)distanceDuel($('map-duel'),mapEvent,chosen,referenceTracks);
  else $('map-duel').innerHTML=duelPanel(mapEvent,chosen);
  const own=saved.map(id=>byId.get(id)).filter(r=>r&&r.family===active.family);
  $('saved-races').hidden=!own.length;
  $('saved-races').innerHTML=savedPanel(own,chosen);
  if(camera&&$('camera'))$('camera').value=camera;
  if(duration&&$('duration'))$('duration').value=duration;
  search();register();
}
function planPanel(){
  return title('Personlig loppplan','planning')+hint('Välj en måltid och ange din totala stopptid. Planen räknar fram passertider och klockslag.')+
    `<div class="controls">
      <label>Måltid<input id="goal" class="time" value="${tm(active.median)}" placeholder="7:30:00"></label>
      <label>Starttid<input id="start" type="time" value="06:00"></label>
      <label>Stopp i minuter<input id="minutes" type="number" min="0" max="1440" step="1" value="0"></label>
      <label>Underlag<select id="strategy">${active.measured?'<option value="median">Median per delsträcka</option><option value="near">Inom 10 % av måltiden</option>':''}<option value="even">Jämn fart</option></select></label>
      <label>Referensgrupp<select id="planSex">${options(active.openClass?sexOptions.slice(0,1):sexOptions,'')}</select></label>
      ${btn('plan','Beräkna','','solid')}</div><div id="planned" aria-live="polite"></div>`;
}
function planRows(){
  return plan.legs.map(l=>[l.name,fmt(l.km,3),tm(l.moving),l.pace,tm(l.arrival),l.wall,tm(l.stop),tm(l.departure)]);
}
const planHead=['Kontroll','Km','Löptid på sträckan','Tempo','Från start','Klockslag','Stopp','Ut från kontroll'];
function computePlan(){
  const input=$('minutes');
  plan=input.value!==''&&input.validity.valid?strategy(active,seconds($('goal').value),+input.value,$('planSex').value,$('strategy').value,$('start').value):null;
  if(!plan){$('planned').innerHTML='<p class="alert">Kontrollera starttid och måltid. Ange hela stoppminuter och lämna tid för löpningen.</p>';return}
  const group=field(active,$('planSex').value);
  const sparse=plan.historical&&group.complete.length*2<group.fin.length;
  const intro=plan.historical?`Bygger på ${plan.count} fullständiga lopp på ${context(active)}. Medianandelarna är omräknade till din måltid.`:
    ($('strategy').value==='even'?'Jämn fart över distansen.':'Färre än fem kompletta lopp i gruppen. Planen använder jämn fart.');
  $('planned').innerHTML=`<p class="insight">${intro} Du behöver hålla <b>${pace(plan.run,active.km)}</b> under ${tm(plan.run)} i rörelse. Beräknad målgång <b>${plan.legs.at(-1).wall}</b>.</p>`+
    (sparse?hint('Bara '+group.complete.length+' av '+group.fin.length+' fullföljande har alla kontrolltider. Urvalet kan ge en skev bild av tempot. Jämför gärna med jämn fart.'):'')+
    table(planHead,planRows())+hint('Stopp fördelas lika mellan delmålen. Stopp som redan ingår i historiska tider kan inte särskiljas. Starttiden är en egen inställning.')+
    `<div class="actions">${btn('csv','Hämta planen som CSV')}${btn('print','Skriv ut loppplan')}</div>`;
}
function downloadPlan(){
  if(!plan)return;
  const csv=[planHead,...planRows()].map(line=>line.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  a.download=active.title+'-'+active.year+'-'+active.label.replace(' ','-')+'-loppplan.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function registerPanel(){
  return title('Resultatdatabas','search')+`<div class="controls">
    <label class="grow">Sök<input id="filter" type="search" placeholder="Namn, tid eller placering"></label>
    <label>År<select id="regYear">${options([['','Alla år'],...yearOptions.filter(([y])=>events[y+"-"+active.family])],active.year)}</select></label>
    <label>Klass<select id="regSex">${options(active.openClass?sexOptions.slice(0,1):sexOptions,'')}</select></label>
    <label>Status<select id="regStatus">${options([['','Alla'],...Object.entries(resultText)],'')}</select></label>
    <label>Sortera efter<select id="sort"><option value="time">Sluttid</option><option value="rank">Klassplacering</option><option value="year">År</option><option value="name">Namn</option><option value="code">Resultatkod</option></select></label>
    ${btn('regReset','Återställ')}</div><div id="regTable"></div>`;
}
let savedOnly=false;
function register(){
  const y=+$('regYear').value,s=$('regSex').value,status=$('regStatus').value,key=$('sort').value;
  const list=editions.filter(e=>e.family===active.family&&(!y||e.year===y)).flatMap(e=>e.rows).filter(r=>
    (!s||s===r.sex)&&(!savedOnly||saved.includes(r.id))&&(!status||r.status===status)&&(!filterBin||(r.t&&r.t>=filterBin[0]&&r.t<filterBin[1]))&&searchKeys(r,$('filter').value));
  list.sort({time:byTime,rank:(a,b)=>(a.rank||Infinity)-(b.rank||Infinity),year:(a,b)=>b.year-a.year||byTime(a,b),name:(a,b)=>Number(!!b.name)-Number(!!a.name)||(a.name||'').localeCompare(b.name||'','sv')||byTime(a,b),code:(a,b)=>a.code.localeCompare(b.code)}[key]);
  const pages=Math.max(1,Math.ceil(list.length/15));
  registerPage=Math.min(pages-1,Math.max(registerPage,0));
  const rows=list.slice(registerPage*15,registerPage*15+15);
  $('regTable').innerHTML=`<div class="between"><b>${list.length} resultat ${filterBin?'från '+tm(filterBin[0])+' till före '+tm(filterBin[1]):savedOnly?'bland sparade':''}</b><span>Sida ${registerPage+1} av ${pages}</span></div>`+
    (rows.length?table(['Löpare','År','Distans','Klass','Klassplats','Totalt','Status','Sluttid','Val'],rows.map(r=>[link(r),r.year,r.label,sexText(r.sex),r.sex==='X'?'–':r.rank,r.total,resultText[r.status],tm(r.t),r.t?btn('pick',chosen.includes(r)?'Ta bort':'Välj',r.id,chosen.includes(r)?'chosen':''):'–'])):hint('Inga matchande resultat.'))+
    `<div class="actions">${registerPage?btn('page','Föregående',-1):''}${registerPage+1<pages?btn('page','Nästa',1):''}<a href="#direct-comparison">Till jämförelse (${chosen.length})</a></div>`;
}
function method(){
 return title('Så fungerar analysen')+`<p>Vi visar ett filtrerat urval från <a href="${source(active)}">${provider(active)}</a>. ${publishers[stage]?'När ålder saknas räknar vi deltagare i vuxenklasser som vuxna. Åldern är då inte verifierad. Ungdomsklasser, kända minderåriga, anonyma och spärrade poster ingår inte.':'Anonyma, spärrade och åldersmässigt osäkra poster ingår inte.'} Antal och placeringar gäller bara urvalet. Lika tid ger samma placering. ${trail?'Tider jämförs i hela sekunder, utan tiondelar.':''}</p>
 <p>Delsträckor kräver tider vid båda kontrollerna. På kartan uppskattas läget mellan tiderna efter andel av loppet. ${active.track?.official&&active.year===2026?'Banlinjen följer arrangörens GPX för 2026.':(active.track?'Referensbanan från '+active.track.year:'En referensbana')+' kan skilja sig från tävlingsbanan.'} Ingen löpares faktiska GPS-position visas.</p>
 <p>Sparade resultatkoder finns i webbläsaren. <a href="/integritet/">Integritet</a> · <a href="mailto:stefan.stebe3@gmail.com?subject=${encodeURIComponent(active.title)}">Dölj eller rätta mitt namn</a></p>${btn('forget','Ta bort sparade koder')}`;
}
function render(){
  const e=active;
  document.body.dataset.route=e.route||'';
  if(typeof CustomEvent!=='undefined')document.dispatchEvent(new CustomEvent('bana',{detail:e.route}));
  document.title=`${e.title} · ${context(e)} · Loppanalys`;
  $('editionLabel').textContent='Resultat'+' · '+context(e);
  $('year').innerHTML=options(yearOptions,e.year);
  $('distances').innerHTML=editions.filter(o=>o.year===e.year).sort((a,b)=>b.family-a.family).map(o=>`<button data-action="openEdition" data-value="${o.key}" aria-pressed="${o===e}">${o.label}</button>`).join('');
  $('summaryContext').textContent=context(e);
  $('facts').innerHTML=facts(e);
  $('qualifier').textContent=`${e.rows.length} resultatposter · ${e.rows.reduce((s,r)=>s+r.pass.slice(1,-1).filter(Boolean).length,0)} mellantider · ${provider(e)}${e.provider==='rr'?(e.timing==='chip'?' · nettotid':' · bruttotid'):''} · ${publishers[stage]?'Vuxen ålder antagen där uppgift saknas':'Vuxna i urvalet'} · ${e.track?.official&&e.year===2026?'Officiell GPX 2026':e.track?'GPX '+e.track.year:document.body.dataset.area==='idre'?(e.family===45?'3D på valbart referensspår':'Uppspelning på distansskala'):trail?'Uppspelning efter distans':'Karta saknas'}`;
  const section=(id,t='',cls='box')=>`<section class="${cls}" id="${id}">${t}</section>`;
  $('sections').innerHTML=section('runner-finder',finder())+section('saved-races')+section('runner-analysis')+section('direct-comparison')+section('map-duel')+section('personal-plan',planPanel())+
    section('field-overview')+section('segments')+section('interval')+section('standouts')+section('class-analysis',e.openClass?hint('Klassindelning saknas för den här upplagan.'):classes(e))+
    (e.clubs.length?section('club-analysis',clubPanel(e)):'')+section('course',courseDetail(e))+section('course-history')+section('results-database',registerPanel())+section('methodology',method());
  $('goToSection').innerHTML=options([
    ['','Gå till analys …'],['runner-finder','Sök löpare'],['direct-comparison','Direktjämförelse'],['map-duel',e.track?'Kartduell i 3D':'Följ loppet'],['personal-plan','Personlig loppplan'],
    ['field-overview','Statistik och placeringar'],['segments','Delsträckelabbet'],...(e.measured?[['interval','Egen delsträcka'],['standouts','Lopp som sticker ut']]:[]),
    ['class-analysis','Klasser och fart'],...(e.clubs.length?[['club-analysis',e.clubs.length===1?'Klubbstatistik':'Klubbjämförelse']]:[]),['course','Bana och höjdprofil'],
    ['course-history','Historik'],['results-database','Resultatdatabas'],['methodology','Källor och metod']
  ],'');
  savedOnly=false;
  updatePicks();paintField();computePlan();elevation();
  $('sections').setAttribute('aria-busy','false');
}
function paintField(){
  $('field-overview').innerHTML=overview(active,sex);
  $('course-history').innerHTML=historyPanel(editions,active,sex);
  paintLab();paintRange();paintHighlights();place();test();
}
function place(){
  if(!$('place'))return;
  const f=field(active,sex),r=f.fin[+$('place').value-1];
  if(!r)return;
  $('placeText').innerHTML=`${link(r)} · plats ${rank(r.t,f.times)} av ${f.fin.length} · ${tm(r.t)} · ${pace(r.t,active.km)}`;
}
function test(){
  if($('testResult'))$('testResult').textContent=timeStatus(field(active,sex),seconds($('testTime').value));
}
function elevation(){
  if(!active.track||!$('elevation'))return;
  const i=+$('elevation').value,t=active.track,[x,y]=t.points[i],p=t.profile,d=t.length*i/1100;
  $('coursePin').setAttribute('cx',x);$('coursePin').setAttribute('cy',y);$('elevationPin').style.left=i/11+'%';
  const j=Math.min(Math.floor(d/p.step),p.dm.length-2),a=(d-j*p.step)/Math.min(p.step,t.length-j*p.step);
  $('altitude').textContent=fmt(d/1000,2)+' km · cirka '+Math.round((p.dm[j]*(1-a)+p.dm[j+1]*a)/10)+' m ö.h.';
  $('elevation').setAttribute('aria-valuetext',$('altitude').textContent);
}
function paintLab(){$('segments').innerHTML=segmentLab(active,sex,segment,unit)}
function paintRange(){
  if(!from&&sortBy==='gain')sortBy='time';
  $('interval').hidden=!active.measured;
  $('interval').innerHTML=stretch(active,sex,from,to,sortBy,expanded);
}
function paintHighlights(){
  $('standouts').hidden=!active.measured;
  $('standouts').innerHTML=highlights(active,sex,highlightMode);
}
function paintClubs(input){
  const needle=$('clubQuery').value.toLowerCase().trim();
  const boxes=[...$('clubs').querySelectorAll('input')];
  if(boxes.filter(b=>b.checked).length>4&&input){input.checked=false;notice('Välj högst fyra föreningar.')}
  const visible=boxes.filter(b=>{
    b.parentNode.hidden=!active.clubs[b.value][0].toLowerCase().includes(needle);
    return !b.parentNode.hidden&&b.checked;
  });
  $('clubResults').innerHTML=clubResults(active,visible.map(b=>active.clubs[b.value]));
}
function showInfo(id){
  const methods={
    starters:['Startande','Alla målgångar och registrerade avbrott. Ej start ingår inte.'],
    finishers:['Fullföljande','Vi kräver både en numerisk klassplacering och en positiv officiell måltid. Andelen räknas av de startande.'],
    dnf:['Brutna lopp','Tidtagaren har markerat DNF. En eventuell klocktid avser senaste registrering och används aldrig som sluttid.'],
    median:['Mediantider','Den mittersta tiden i varje sorterad grupp. Vid jämnt antal används medelvärdet av mittparet. K och M är tidtagarens klasser.'],
    fastest:['Snabbaste tider','Kortaste registrerade måltid totalt och per tävlingsklass.'],
    search:['Sök löpare','Sök på namn, resultatkod, sluttid eller exempelvis ”plats 5”. Du kan välja alla år för en distans. Samma namn kan tillhöra olika personer. Varje resultat visas för sig.'],
    duel:['Direktjämförelse','De två första valen jämförs på gemensamma kontroller. Luckan är första löparens tid minus den andras. Med en tillgänglig 3D-bana kan du öppna en passering i kartan.'],
    map:['Kartduell','Positionen beräknas mellan två kända passeringar på referensspåret. Klicka på tiderna eller dra i höjdprofilen. Vid gruppföljning styr den främsta löparen tidsvalet.'],
    segments:['Delsträckor','Varje deltid är skillnaden mellan två intilliggande mätpunkter för samma löpare. Placeringar jämförs inom den grupp som har hela tidsserien.'],
    planning:['Loppplan','Medianen av varje sträckas andel av löparens sluttid normaliseras till din löptid. Om referensgruppen är för liten används jämn fart.'],
    distribution:['Statistik','Välj en klass för att avgränsa fältet. Percentiler beräknas med linjär interpolation mellan de sorterade tiderna. Endast målgångar ingår i tidsfördelningen.'],
    history:['Historik','Distansfamiljen omfattar även äldre distansnamn. Varje år bedöms separat. Olika banor kan ha samma distansnamn.']
  };
  const [name,body]=methods[id];$('infoTitle').textContent=name;$('explain').textContent=body;$('info').showModal();
}
function clearRegister(){
  $('filter').value='';$('regYear').value=active.year;$('regSex').value='';$('regStatus').value='';$('sort').value='time';
  filterBin=null;savedOnly=false;registerPage=0;
}
function openMap(rows,index=0,at=0){
  if(!rows.length||rows.some(r=>r.key!==rows[0].key))return notice('Välj samma år och distans på alla resultat.');
  if(!events[rows[0].key].track)return notice('Karta saknas för den här upplagan.');
  course.open(events[rows[0].key],rows,{index,at,camera:$('camera')?.value||'flight',duration:+$('duration')?.value||0,name:rows.length===1?'Följ '+displayName(rows[0]):'Kartduell'});
}
async function copy(profile=null){
  writeState();
  const u=new URL(location.href);
  if(profile){
    const entry=lists.find(m=>m.year===profile.year&&m.family===profile.family);
    u.searchParams.set('ar',entry.year);u.searchParams.set('distans',entry.key);
    u.searchParams.set('profil',profile.id);u.searchParams.set('val','ingen');u.hash='runner-analysis'}
  try{await navigator.clipboard.writeText(u.href);notice('Länk kopierad.')}
  catch{
    $('infoTitle').textContent='Kopiera länk';
    $('explain').innerHTML='<p>Markera och kopiera länken.</p><input readonly aria-label="Länk">';
    const input=$('explain').querySelector('input');input.value=u.href;$('info').showModal();input.select();
  }
}
function persist(){try{localStorage.setItem(document.body.dataset.area+'-resultat-v1',JSON.stringify(saved))}catch{notice('Sparade resultat finns kvar tills sidan laddas om.')}}
function action(type,value,b){
  const r=byId.get(value);
  let anchor='';
  switch(type){
    case 'openEdition':return change(value);
    case 'jump':return scroll(value);
    case 'podium':{
      const [key,category]=value.split(':');
      const group=podium(events[key],category);
      if(!group.length)return;
      chosen=group;anchor='map-duel';break;
    }
    case 'clear':chosen=[];break;
    case 'pick':
      if(chosen.includes(r))chosen=chosen.filter(x=>x!==r);
      else if(chosen.length>=5)return notice('Högst fem kan väljas. Ta först bort en löpare.');
      else if(r?.t)chosen.push(r);
      break;
    case 'first':chosen=[r,...chosen.filter(x=>x!==r)];break;
    case 'swap':[chosen[0],chosen[1]]=[chosen[1],chosen[0]];break;
    case 'shareProfile':return copy(r);
    case 'profile':person=r;anchor='runner-analysis';break;
    case 'closeProfile':person=null;anchor='runner-finder';break;
    case 'save':saved=saved.includes(value)?saved.filter(v=>v!==value):[...saved,value];persist();break;
    case 'forget':saved=[];persist();notice('Alla sparade koder har tagits bort.');break;
    case 'favorites':favs=!favs;if(favs){$('query').value='';$('findYear').value='';$('findSex').value=''}return search();
    case 'allHits':clearRegister();$('filter').value=$('query').value;$('regYear').value=$('findYear').value;$('regSex').value=$('findSex').value;savedOnly=favs;register();return scroll('results-database');
    case 'regReset':clearRegister();return register();
    case 'page':registerPage+=+value;register();return scroll('results-database');
    case 'expandInterval':expanded=!expanded;paintRange();return scroll('interval');
    case 'pair':return openMap(chosen.slice(0,2));
    case 'duel':return openMap(chosen);
    case 'seek':{const [i,t]=value.split(':');return openMap(chosen.slice(0,2),+i,+t)}
    case 'watch':{const [id,t]=value.split(':');return openMap([byId.get(id)],0,+t)}
    case 'manualMap':{
      if(!active.track)return notice('Ingen karta för denna upplaga.');
      const a=seconds($('ownA').value),c=seconds($('ownB').value);
      if(!a||!c){$('ownDiff').textContent='Ange två giltiga tider.';return}
      return course.open(active,[],{manual:[a,c],name:'Egna tider',camera:$('camera')?.value||'flight',duration:+$('duration')?.value||0});
    }
    case 'manual':{const d=compare(seconds($('ownA').value),seconds($('ownB').value));$('ownDiff').textContent=d?(d.leader?d.leader+' är '+tm(d.gap)+' snabbare.':'Tiderna är lika.'):'Ange två giltiga tider.';return}
    case 'plan':return computePlan();
    case 'csv':return downloadPlan();
    case 'print':return window.print();
    case 'quant':$('testTime').value=tm(+value);test();return scroll('testTime');
    case 'testTime':return test();
    case 'leg':segment=+value;paintLab();return scroll('segments');
    default:return;
  }
  updatePicks();writeState(!!anchor,anchor||location.hash);
  if(anchor)scroll(anchor);
  if(type==='podium'&&events[chosen[0].key].track)openMap(chosen);
  if(type==='pick'||type==='save'){
    const next=[...document.querySelectorAll('[data-action="'+type+'"]')].find(el=>el.dataset.value===value);
    next?.focus({preventScroll:true});
  }
}
function wire(){
  $('share').onclick=()=>copy();$('close').onclick=()=>$('info').close();
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if(d.help)return showInfo(d.help);
    if(d.bin){clearRegister();filterBin=[+d.bin,+d.bin + +d.size];$('regSex').value=sex;register();scroll('results-database');return}
    if(d.action)action(d.action,d.value,b);
  });
  document.addEventListener('change',ev=>{
    const {id,value,selectedIndex}=ev.target;
    if(id==='camera'||id==='duration')return writeState();
    if(id==='goToSection'&&value){ev.target.selectedIndex=0;writeState(true,value);scroll(value);return}
    if(id==='year')return change(value+'-'+(events[value+'-'+active.family]?active.family:lists.find(m=>m.year===+value).family));
    if(id==='findYear'||id==='findSex')return search();
    if(id==='sex'){sex=value;paintField();writeState();return}
    if(id==='speedUnit'){unit=selectedIndex===1;return paintLab()}
    if(id==='highlightMode'){highlightMode=+value;paintHighlights();return $('highlightMode').focus({preventScroll:true})}
    if(id==='intervalStart'||id==='intervalEnd'||id==='intervalSort'){
      from=+$('intervalStart').value;to=Math.max(from+1,+$('intervalEnd').value);sortBy=$('intervalSort').value;
      expanded=false;paintRange();return $(id).focus({preventScroll:true});
    }
    if(ev.target.closest('#clubs'))return paintClubs(ev.target);
    if(id==='segmentIndex'){segment=+value;return paintLab()}
    if(['regYear','regSex','regStatus','sort'].includes(id)){registerPage=0;if(id==='regYear')filterBin=null;register()}
    if(['strategy','planSex','goal','minutes','start'].includes(id))computePlan();
  });
  document.addEventListener('input',ev=>{
    const id=ev.target.id;
    if(id==='query')search();
    if(id==='clubQuery')paintClubs();
    if(id==='filter'){registerPage=0;register()}
    if(id==='elevation')elevation();
    if(id==='place')place();
    if(id==='testTime')test();
    if(['goal','minutes','start'].includes(id))computePlan();
  });
  window.addEventListener('popstate',()=>{
    document.querySelector('#map-duel dialog[open]')?.close();
    restore();if(location.hash)scroll(location.hash.slice(1));
  });
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a[href^="#"]');
    if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
    const id=a.hash.slice(1);if(!$(id))return;
    ev.preventDefault();writeState(true,id);scroll(id);
  });
}
async function init(){

  const [results,tracks]=await Promise.all([resultsFor(requested(),lists),getTracks().catch(()=>({}))]);
  referenceTracks=tracks;
  editions=lists.map(m=>{
    const key=m.year+'-'+m.family;
    if(results[key])return edition(m,results[key],tracks[m.route]);
    return {...m,key};
  });
  if(editions.some(e=>e.family===requested().family&&!Array.isArray(e.rows)))throw Error('Ofullständig serie');
  for(const e of editions){events[e.key]=e;if(Array.isArray(e.rows))for(const r of e.rows)byId.set(r.id,r)}
  saved=saved.filter(k=>typeof k==='string'&&/^20\d\d-\d+-[a-f0-9]{12}-[KMX]\d{3,5}$/.test(k));
  restore();wire();
  if(location.hash)requestAnimationFrame(()=>scroll(location.hash.slice(1)));
}
init().catch(err=>{
  console.error(err);$('sections').innerHTML='<div class="box" role="alert">Resultaten kunde inte läsas. <button id="retry">Ladda om</button></div><section id="map-duel"></section>';
  $('retry').onclick=()=>location.reload();
});
