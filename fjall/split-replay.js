import {reference,drawCourse} from './route2.js?v=geo16';
import {replayRows,tm,fmt,podium} from './field.js?v=trail7';
import {esc,badge} from './charts.js?v=fjall2';
import {btn} from './panels.js?v=trail7';
import {openTrack} from './terrain.js?v=fjall2';

// A distance scale remains usable without an authenticated route for this edition.
export function distanceDuel(box,e,selected,tracks){
  const valid=selected.length>0&&selected.every(r=>r.key===e.key);
  const runners=valid?replayRows(e,selected):[];
  const colors=['#ba4329','#186a9e','#008367','#c15a13','#6251bc'];
  const controls=(e.openClass?[['all','totalt']]:[['M','herrar'],['K','damer']]).map(([sex,label])=>
    podium(e,sex).length===3?btn('podium','Topp 3 '+label,e.key+':'+sex,'solid'):'').join('');
  const ref=reference(e);
  const laps=document.body.dataset.area==='black'?e.family/10:0;
  const refs=e.family===45?Object.values(tracks).filter(t=>t.race==='idre'&&t.id.startsWith('idre-renens-stig-'))
    .sort((a,b)=>Math.abs(+a.year-e.year)-Math.abs(+b.year-e.year)):[];
  box.innerHTML=`<div class="sectionTop"><h2>Följ loppet · ${e.label} · ${e.year}</h2></div>
    <p>${ref?'Referensbana '+ref.label+' · '+ref.year+' · '+fmt(ref.km,2)+' km. Markörerna följer andelen av distansen. Sträckningen kan skilja sig från tävlingsåret.':'Verifierad banlinje saknas för den här upplagan. Följ löparna längs distansskalan.'} ${e.measured?'Vi använder registrerade passeringar och sluttider.':'Uppspelningen bygger på sluttider.'} Mellan mätpunkterna uppskattas läget med jämn fart.</p>
    ${laps?'<p><b>'+laps+' varv</b> · Varvning vid Västerås SOK. '+(e.measured?'Registrerade varv används när de finns.':'Endast sluttider finns för denna lista.')+'</p>':''}
    <div class="actions">${controls}<a href="#runner-finder">Välj löpare själv</a>${selected.length?btn('clear','Rensa val'):''}</div>`;
  if(window.kullaMap||window.raceMaps){
    box.querySelector('.actions').insertAdjacentHTML('afterend',(window.kullaMap?.ask(e)||window.raceMaps.info(e))+(window.kullaMap&&ref?.archiveTrace?'<p>Källa · <a href="'+ref.sourceUrl+'">ITRA via Trace de Trail</a></p>':''));
    if(ref&&!valid)drawCourse(box,e,colors,0);
  }
  if(!valid){
    box.insertAdjacentHTML('beforeend','<p class="hint">'+(selected.length?'Välj löpare från samma år för att spela upp loppet.':'Välj upp till fem målgångar eller använd en av toppknapparna.')+'</p>');
    return;
  }
  const end=Math.max(...runners.map(r=>r.points.at(-1)[1]));
  const ticks=e.x.slice(1,-1).map(x=>`<i style="position:absolute;left:${100*x/e.km}%;height:100%;border-left:1px solid #627684"></i>`).join('');
  box.insertAdjacentHTML('beforeend',`<div class="actions"><button type="button" class="gold" id="racePlay">Spela</button>
    <button type="button" id="raceReset">Till start</button>
    <label>Speltid<select id="raceSpeed">${[30,60,120].map(v=>`<option value="${v}">${v} s</option>`).join('')}</select></label>
    <b id="raceClock" style="font-variant-numeric:tabular-nums"></b></div>
    <input id="raceScrub" type="range" min="0" max="${end}" value="0" step="1" aria-label="Tid från start" style="width:100%;accent-color:var(--forest)">
    <div class="between"><small>Start</small><small>Mål · ${fmt(e.km,2)} km</small></div>
    ${runners.map((r,i)=>`<div style="margin:1rem 0"><div class="between"><b>${badge(i)} ${esc(r.display)}</b><span data-distance></span></div>
      <div style="margin-top:7px;position:relative;background:#e6e9eb;border-radius:8px;height:13px">${ticks}<div data-fill style="background:${colors[i]};height:100%;border-radius:8px;transform-origin:left;transform:scaleX(0)"></div></div></div>`).join('')}
    <label>Hoppa till den tidigaste passeringen i gruppen
      <select id="raceJump" style="max-width:100%"><option value="">Välj kontroll …</option>${e.stops.slice(1).map((s,i)=>{
        const times=selected.map(r=>r.pass[i+1]).filter(Number.isFinite);
        return times.length?`<option value="${Math.min(...times)}">${esc(s)}</option>`:'';
      }).join('')}</select></label>
    ${refs.length?`<h3>Prova en annan banversion i 3D</h3><p class="note">Tiderna är från ${e.year}. Kontrollerna placeras efter andel av loppet på det referensspår du väljer. Sträckningen kan skilja sig från tävlingsbanan.</p>
      <div class="actions">${refs.map(t=>`<button type="button" data-ref="${esc(t.id)}">Visa på GPX ${esc(t.year)}</button>`).join('')}</div>`:''}`);
  const el=id=>box.querySelector('#'+id),play=el('racePlay'),range=el('raceScrub'),speed=el('raceSpeed'),clock=el('raceClock');
  const fills=box.querySelectorAll('[data-fill]'),readouts=box.querySelectorAll('[data-distance]');
  const move=drawCourse(box,e,colors,runners.length);
  let seconds=0,frame=0,last=0;
  function paint(value){
    seconds=Math.min(end,value);
    range.value=String(Math.round(seconds));
    clock.textContent=tm(seconds)+' / '+tm(end);
    range.setAttribute('aria-valuetext',tm(seconds));
    runners.forEach(({points},i)=>{
      const next=points.findIndex(p=>p[1]>seconds);
      let fraction=1;
      if(next>0){
        const [x,t]=points[next-1],[x1,t1]=points[next];
        fraction=x+(x1-x)*(seconds-t)/(t1-t);
      }
      move(i,fraction);
      fills[i].style.transform='scaleX('+fraction+')';
      readouts[i].textContent=fraction===1?'I mål · '+tm(points.at(-1)[1]):fmt(e.km*fraction,2)+' km'+(laps?' · Varv '+Math.min(laps,1+Math.floor(fraction*laps))+' av '+laps:'');
    });
  }
  function stop(){cancelAnimationFrame(frame);frame=0;play.textContent=seconds>=end?'Spela igen':'Spela'}
  function tick(now){
    if(!play.isConnected)return;
    paint(seconds+Math.max(0,now-last)*end/(1000*Number(speed.value)));last=now;
    if(seconds>=end)stop();else frame=requestAnimationFrame(tick);
  }
  play.onclick=()=>{
    if(frame)return stop();
    if(seconds>=end)paint(0);
    last=performance.now();play.textContent='Pausa';frame=requestAnimationFrame(tick);
  };
  range.oninput=()=>{paint(+range.value);stop()};
  el('raceReset').onclick=()=>{paint(0);stop()};
  el('raceJump').onchange=ev=>{if(ev.target.value){paint(+ev.target.value);stop();ev.target.value=''}};
  for(const button of box.querySelectorAll('[data-ref]'))button.onclick=()=>{
    stop();openTrack({...e,track:tracks[button.dataset.ref]},selected,{at:Math.floor(seconds),name:'Kartduell på referensspår'});
  };
  paint(0);
}
