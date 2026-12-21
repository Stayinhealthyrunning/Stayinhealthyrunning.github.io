import {event,lists,groups,course,help} from './event.mjs';
import {seconds,time,compare,plan,fieldText} from './metrics.mjs';
const $=id=>document.getElementById(id);
const sv=n=>n.toLocaleString('sv-SE');
const pct=(n,total)=>(100*n/total).toLocaleString('sv-SE',{maximumFractionDigits:1,minimumFractionDigits:1})+' %';
const years=[...new Set(lists.map(e=>e.year))].sort((a,b)=>b-a);
const get=(y,f)=>lists.find(r=>r.year===y&&r.family===f);
const link=e=>'https://my.raceresult.com/'+e.source+'/results'+(e.fragment??'');
const scope=e=>e.label+' · '+e.year;
const values=new Map();
let active,stats,state;
function readState(){
  const url=new URL(location.href),year=Number(url.searchParams.get('ar'));
  const ed=lists.find(r=>r.year===year&&r.key===url.searchParams.get('distans'));
  return ed||get(year,event.first)||get(years[0],event.first);
}
function route(e){
  const u=new URL(location.pathname,location.origin);
  u.searchParams.set('distans',e.key);u.searchParams.set('ar',e.year);
  return u;
}
function choose(next,scroll=false){
  if(next!==active){history.pushState(null,'',route(next));draw(next)}
  if(scroll)$('race-header').scrollIntoView();
}
function message(text){
  $('feedback').textContent=text;clearTimeout(message.timeout);
  message.timeout=setTimeout(()=>$('feedback').textContent='',3500);
}
function showInfo(title,content){
  $('infoTitle').textContent=title;
  $('explain').innerHTML=content;
  $('info').showModal();
}
async function share(){
  const url=route(active).href;
  const title=event.title+' · '+scope(active);
  try{
    if(navigator.share){await navigator.share({title,url});return}
    await navigator.clipboard.writeText(url);
    message('Länken till distansen har kopierats.');
  }catch(e){
    if(e.name==='AbortError')return;
    showInfo('Dela distans och år','<label>Kopiera länken<input readonly id="copy"></label>');
    $('copy').value=url;$('copy').select();
  }
}
$('share').onclick=share;
$('close').onclick=()=>$('info').close();
$('info').onclick=e=>{if(e.target===$('info')&&e.offsetX<0)$('info').close()};
window.addEventListener('popstate',()=>{if($('info').open)$('info').close();if(active!==readState())draw(readState())});
const label=t=>'<strong>'+t+'</strong>';
const info=id=>'<button type="button" class="info" aria-label="Om '+help[id].title+'" data-help-id="'+id+'"><span aria-hidden="true">i</span></button>';
const heading=(t,i)=>'<div class="sectionTop"><h2>'+t+'</h2>'+info(i)+'</div>';
document.addEventListener('click',e=>{
  const id=e.target.closest('[data-help-id]')?.dataset.helpId;
  if(!id)return;
  const h=help[id];
  showInfo(h.title,'<p class="note">'+event.title+' · '+scope(active)+'</p>'+h.body.replaceAll('**','').replaceAll('`','').split(/ (?=Källa|Underlag:|Metod:|Tolkning:|Begränsning:)/).map(s=>'<p>'+s+'</p>').join(''));
});
const card=(t,value,sub,id,classes='')=>'<article class="fact"><h3>'+t+info(id)+'</h3><strong class="'+classes+'">'+value+'</strong><small>'+sub+'</small></article>';
function facts(){
  const a=active, statsHere=!!stats;
  $('summaryContext').textContent=scope(a)+' · '+a.rows+' poster';
  if(statsHere){
    const s=stats;
    $('summaryTitle').textContent='Loppet i siffror';
    $('facts').innerHTML=card('Startande',s.start,s.dns+' kom inte till start','starters')
      +card('Fullföljde',s.n,pct(s.n,s.start)+' av startande','finishers','positive')
      +card('DNF',s.dnf,pct(s.dnf,s.start)+' bröt loppet','dnf','dnf')
      +card('Mediantid',time(s.q[2]*60,true),'Medeltid '+time(s.mean*60,true)+' · tim:min','median')
      +card('Snabbaste 10 %',time(s.q[0]*60,true),'Tidsgräns P10 · tim:min','percentiles');
    $('qualifier').textContent='Placerade med giltig tid ingår i tidsmåtten. Gruppmåtten är avrundade till hela minuter. Kvinno- och mansklasser samt individuella topptider visas inte i denna vy.';
  }else{
    const pack=lists.filter(x=>x.year===a.year).sort((a,b)=>a.order-b.order);
    const total=pack.reduce((n,x)=>n+x.rows,0);
    $('summaryTitle').textContent='Året i siffror';
    $('facts').innerHTML=pack.map(x=>card(x.label,x.rows,x===a?'Vald distans':pct(x.rows,total)+' av posterna','lists',x===a?'positive':'')).join('')+
      card('Totalt',sv(total),'Fyra distanser','lists');
    $('qualifier').textContent='Antal poster i resultatlistorna. Även den som inte startade kan finnas med.';
  }
}
function source(){
  $('findingHelp').innerHTML=info('source');
  $('sourceCopy').innerHTML='Välj <b>'+active.label+'</b> i arrangörens lista för '+active.year+'. Sök där efter namn eller startnummer. Här kan du analysera en sluttid utan att ange namn.';
  $('rr').href=link(active);$('rr').textContent='Resultat hos Race Result';
  $('lookup').innerHTML='<form class="actions" id="personal"><label for="own">Din sluttid</label>'+input('own','Din sluttid')+'<button type="submit" class="solid">Visa min analys</button><button type="button" id="erase">Rensa</button></form><p class="alert" role="alert" id="ownError"></p>';
  $('own').value=timeOrEmpty(state.own);
  $('personal').onsubmit=e=>{
    e.preventDefault();const n=seconds($('own').value);
    if(!n){$('ownError').textContent=err;$('own').focus();return}
    $('ownError').textContent='';state.own=n;$('own').value=time(n);personal(true);
  };
  $('erase').onclick=()=>{state.own=null;$('own').value='';$('ownError').textContent='';personal(false);$('own').focus()};
  personal(false);
}
const err='Skriv en positiv tid som tim:min:sek eller med enbart siffror, till exempel 63000 för 6:30:00.';
const input=(id,title)=>'<input class="time" id="'+id+'" aria-label="'+title+'" placeholder="t:mm:ss" inputmode="numeric" maxlength="8" autocomplete="off" spellcheck="false">';
const timeOrEmpty=t=>t?time(t):'';
function reference(t){
  if(!stats)return 'Du kan använda tiden som mål eller jämföra den med en annan sluttid från samma upplaga.';
  const gap=compare(t,stats.q[2]*60);
  return (gap.gap===0?'Samma tid som den avrundade medianen.':time(gap.gap)+(gap.leader==='A'?' snabbare':' långsammare')+' än den avrundade medianen.')+' '+fieldText(t,stats);
}
function personal(focus){
  const el=$('runner-analysis'),t=state.own;
  el.hidden=!t;el.className='box';el.innerHTML='';if(!t)return;
  el.innerHTML=heading('Din tid · '+time(t),'personal')+'<p>'+reference(t)+'</p><div class="actions"><button id="useA" class="solid">Lägg till jämförelse</button><button id="usePlan">Planera med tiden</button></div><p class="note">Egen inmatning · '+scope(active)+'</p>';
  $('useA').onclick=()=>{state.a=t;$('a').value=time(t);runComparison(false);$('b').focus();$('direct-comparison').scrollIntoView()};
  $('usePlan').onclick=()=>setPlan(t,true);
  if(focus){el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}
}
function presets(id){
  if(!stats)return '';
  return '<div class="choice">'+[1,2,3].map(i=>'<button type="button" data-into="'+id+'" data-threshold="'+i+'">'+['','P25','Median','P75'][i]+' · '+time(stats.q[i]*60,true)+'</button>').join('')+'</div>';
}
function comparison(){
  $('direct-comparison').innerHTML=heading('Direktjämförelse','duel')+
    '<p class="hint">Jämför två tider på '+scope(active)+'. '+(stats?'Välj en tidsgräns från fältet eller ange egna tider.':'Ange två sluttider från samma lopp. Ingen tid sparas efter omladdning.')+'</p>'+
    '<form id="pair"><div class="grid2">'+['a','b'].map(id=>'<div class="pane '+id+'"><label for="'+id+'" class="paneTitle"><span class="badge">'+id.toUpperCase()+'</span>Sluttid '+id.toUpperCase()+'</label>'+input(id,'Sluttid '+id.toUpperCase())+presets(id)+'</div>').join('')+
    '</div><div class="actions"><button class="solid">Jämför tider</button><button id="swap" type="button">Byt A/B</button><button id="clear" type="button">Rensa båda</button></div></form><p role="alert" class="alert" id="cmpError"></p><div class="output" aria-live="polite" id="difference"></div>';
  for(const id of ['a','b']){$(id).value=timeOrEmpty(state[id]);$(id).oninput=()=>{state[id]=seconds($(id).value);runComparison(false)}}
  $('pair').onsubmit=e=>{e.preventDefault();runComparison(true)};
  $('swap').onclick=()=>{[$('a').value,$('b').value]=[$('b').value,$('a').value];runComparison(false)};
  $('clear').onclick=()=>{$('a').value=$('b').value='';runComparison(false);$('a').focus()};
  runComparison(false);
}
function runComparison(validate){
  const a=state.a=seconds($('a').value),b=state.b=seconds($('b').value);
  const c=compare(a,b);$('cmpError').textContent='';$('difference').innerHTML='';
  if(!c){if(validate){$('cmpError').textContent=err;$(a?'b':'a').focus()}return}
  if(validate){$('a').value=time(a);$('b').value=time(b)}
  $('difference').innerHTML=label(c.gap?c.leader+' är '+time(c.gap)+' snabbare.':'Tiderna är lika.')+
    '<p>A · '+time(a)+' &nbsp; B · '+time(b)+'</p><div class="actions"><button data-target="a">Planera efter A</button><button data-target="b">Planera efter B</button></div>';
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.threshold&&stats){
    const t=stats.q[Number(b.dataset.threshold)]*60;
    if(b.dataset.into==='target')setPlan(t,true);
    else{$(b.dataset.into).value=time(t);runComparison(false)}
  }
  if(b?.dataset.target)setPlan(state[b.dataset.target],true);
});
function mapView(){
  const view=$('map-duel');
  view.innerHTML=heading('Kartduell i 3D','map');
  if(!course){
    view.innerHTML+='<p class="hint">För att spela upp ett verkligt lopp behövs rätt årgång av banan och löparnas mellantider. De uppgifterna är ännu inte verifierade för offentlig visning.</p>';
    return;
  }
  view.innerHTML+='<div class="line"><p class="hint">Prova '+active.label+' på referensspåret märkt 2025. En duell här är en simulering, inte en uppspelning av tävlingen '+active.year+'.</p><button id="open3d" class="gold">Öppna 3D-kartan</button></div><div class="actions"><button id="usePair">Simulera med A och B</button></div><p class="note" role="status" id="mapNotice"></p>';
  $('open3d').onclick=()=>course.open(active,null);
  $('usePair').onclick=()=>{
    if(!state.a||!state.b){$('mapNotice').textContent='Fyll i två tider i Direktjämförelse först.';$(state.a?'b':'a').focus();return}
    $('mapNotice').textContent='';
    course.open(active,[time(state.a),time(state.b)]);
  };
}
function planner(){
  $('personal-plan').innerHTML=heading('Personlig loppplan','planning')+
   '<p class="hint">Hur mycket tid kan du lägga på vätskestationer? Ange din måltid och den sammanlagda tiden för alla stopp.'+(stats?' Förvalet är fältets avrundade median.':'')+'</p>'+
   '<form id="planForm"><div class="planControls"><label for="target">Måltid '+input('target','Måltid')+'</label><label for="stops">Stopp i minuter<input class="time" type="number" id="stops" min="0" max="5999" step="1" value="0" inputmode="numeric" required></label><button class="solid">Bygg loppplan</button></div>'+
   '<div class="actions">'+[-15,-5,5,15].map(m=>'<button class="ajust" type="button" data-step="'+m+'">'+(m<0?'−':'+')+Math.abs(m)+' min</button>').join('')+'<button type="button" id="resetPlan">'+(stats?'Återställ till median':'Nollställ')+'</button></div></form><p id="planError" role="alert" class="alert"></p>'+
   '<div id="itinerary" aria-live="polite" class="output"></div>';
  $('target').value=timeOrEmpty(state.target);
  $('stops').value=state.pause;
  $('planForm').onsubmit=e=>{e.preventDefault();calculate(true)};
  $('target').oninput=$('stops').oninput=()=>calculate(false);
  $('resetPlan').onclick=()=>{$('stops').value=0;setPlan(stats?stats.q[2]*60:null,false)};
  document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
    const old=seconds($('target').value),t=old+Number(b.dataset.step)*60;
    if(!old||t<1||t>=360000){$('planError').textContent='Ange först en giltig måltid. Justeringen måste ge en positiv tid under 100 timmar.';return}
    setPlan(t,false);
  });
  calculate(false);
}
function setPlan(t,jump){
  $('target').value=timeOrEmpty(t);
  calculate(Boolean(t));
  if(jump){$('target').focus({preventScroll:true});$('personal-plan').scrollIntoView()}
}
function calculate(validate){
  const t=state.target=seconds($('target').value);
  const pause=state.pause=$('stops').value;
  const result=plan(t,Number(pause));
  $('planError').textContent='';$('itinerary').innerHTML='';
  if(!result||pause===''){
    if(validate||t)$('planError').textContent=t?'Ange hela minuter för stoppen. Summan måste vara kortare än måltiden.':err;
    return;
  }
  if(validate)$('target').value=time(t);
  $('itinerary').innerHTML=label('Tid i rörelse · '+time(result.run))+
  '<p>'+scope(active)+' &nbsp;·&nbsp; Måltid '+time(t)+' &nbsp;·&nbsp; Stopp '+time(result.stop)+'</p><p>'+fieldText(t,stats)+'</p><div class="actions"><button id="printPlan">Skriv ut loppplan</button></div>';
  $('printPlan').onclick=()=>window.print();
}
function field(){
  const view=$('field-overview');
  view.hidden=!stats;view.innerHTML='';
  if(!stats)return;
  const max=Math.max(...stats.bins.map(b=>b[1]));
  let last=0;
  const bars=stats.bins.map(([end,n])=>{
    const span=last===0?'Under '+time(end*60,true):end===null?'Från '+time(last*60,true):time(last*60,true)+'–'+time(end*60,true);last=end;
    return '<div class="binrow"><span>'+span+'</span><span class="rail"><i style="width:'+100*n/max+'%"></i></span><strong>'+n+'</strong></div>';
  }).join('');
  view.innerHTML=heading('När gick fältet i mål?','distribution')+'<p class="hint">'+stats.n+' placerade med tid · '+scope(active)+'. Tider anges i timmar och minuter. Den övre gränsen ingår i nästa intervall.</p><div class="bins">'+bars+'</div><div class="methodLine"><h3>Fältets tidsgränser</h3>'+info('percentiles')+'</div><p class="note">Välj en tid för att föra över den till din loppplan.</p><div class="thresholds">'+
    stats.q.map((n,i)=>'<button data-into="target" data-threshold="'+i+'"><span>'+['P10','P25','P50 · median','P75','P90'][i]+'</span><b>'+time(n*60,true)+'</b></button>').join('')+'</div>';
}
function archive(){
  const family=years.map(y=>get(y,active.family)).reverse();
  const max=Math.max(...family.map(r=>r.rows));
  const row=ed=>'<button data-ed="'+ed.year+'-'+ed.family+'" aria-pressed="'+(ed===active)+'">';
  $('course-history').innerHTML=heading('Resultatlistan genom åren','history')+
   '<p class="hint">Välj en rad för att byta år. Staplarna visar antalet poster per upplaga.'+([2,3].includes(active.family)?' Distansen bytte namn från '+family[0].label+' till '+family.at(-1).label+' år 2025. Banorna kan skilja sig åt.':'')+'</p>'+
   '<div class="history">'+family.map(ed=>row(ed)+'<b>'+ed.year+'</b><span>'+ed.label+'</span><span class="rail"><i style="width:'+100*ed.rows/max+'%"></i></span><strong>'+ed.rows+'</strong></button>').join('')+'</div>';
  $('results-database').innerHTML=heading('Resultatarkiv','lists')+
   '<p class="hint">Alla 24 listor omfattar sammanlagt '+sv(lists.reduce((n,r)=>n+r.rows,0))+' poster. Välj distans och år för att öppna översikten.</p><div class="archive">'+
   years.map(y=>'<div class="season"><b>'+y+'</b>'+lists.filter(r=>r.year===y).sort((a,b)=>a.order-b.order).map(r=>row(r)+'<span>'+r.label+'</span><b>'+r.rows+'</b></button>').join('')+'</div>').join('')+'</div>';
  document.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{const [yr,f]=b.dataset.ed.split('-').map(Number);choose(get(yr,f),true)});
}
function methods(){
  $('methodology').innerHTML=heading('Så fungerar analysen','method')+
   '<details><summary>Underlag och datatäckning</summary><p>Listorna kommer från UKA PAIN via Race Result. Den 21 december 2026 stämdes varje distans av mot motsvarande lista för hela tävlingen. En post är ett resultat-ID inom en distans och en upplaga. Listorna omfattar även personer som inte startade.</p><p>'+
   (stats?'Vi räknar placerade med positiv tid och skiljer dem från DNF (brutet) och DNS (ej start). En registrerad tid för en löpare som brutit räknas aldrig in i sluttiderna. Median och medel beräknas på hela urvalet före avrundning till minuter. Den valda listan ger inte en verifierad serie av mellantider.':'Översikten visar listornas storlek. Besök arrangörens resultat för tider, placering och status.')+
   '</p><p><a href="https://www.ukapain.se/resultat" target="_blank" rel="noopener noreferrer">Arrangörens resultatarkiv</a></p></details>'+
   '<details><summary>Jämförelse och loppplan</summary><p>A och B jämförs på samma distans och år. Skillnaden är den längre tiden minus den kortare. Din tid i rörelse är måltiden minus summan av stoppen. Vi fördelar inga tider på kontroller utan verifierade passager.</p><p>Du kan skriva 6:30:00, 63000 eller 630 för sex timmar och trettio minuter. En inmatad tid hör till din pågående session och följer inte med i delningslänken.</p></details>'+
   '<details><summary>Integritet och rättelser</summary><p>Inga deltagarnamn, startnummer eller individuella resultat ingår här. Inmatade tider bearbetas bara i webbläsaren. Ladda om sidan för att rensa dem. Delningslänken innehåller enbart distans och år. Herobilden är en illustration.</p><p><a href="https://www.loppanalys.se/integritet/">Läs mer om integritet och rättelser</a></p></details>';
}
function draw(ed){
  active=ed;const key=ed.year+'-'+ed.family;
  stats=groups[key]||null;
  if(!values.has(key))values.set(key,{a:null,b:null,own:null,pause:'0',target:stats?stats.q[2]*60:null});
  state=values.get(key);
  $('year').value=ed.year;
  $('distances').replaceChildren(...lists.filter(r=>r.year===ed.year).sort((a,b)=>a.order-b.order).map(r=>{
    const b=document.createElement('button');b.textContent=r.label;
    b.setAttribute('aria-pressed',String(ed===r));b.onclick=()=>{choose(r);document.querySelector('#distances [aria-pressed="true"]').focus({preventScroll:true})};return b;
  }));
  $('editionLabel').textContent=ed.label+' · '+ed.year+' · '+ed.rows+' poster i resultatlistan';
  $('review').textContent=course?'Privat granskning':'Förhandsvisning';
  document.title=event.title+' · '+scope(ed)+' | Loppanalys.se';
  facts();source();comparison();mapView();planner();field();archive();methods();
}
$('year').replaceChildren(...years.map(y=>new Option(y,y)));
$('year').onchange=()=>choose(get(Number($('year').value),active.family));
draw(readState());
