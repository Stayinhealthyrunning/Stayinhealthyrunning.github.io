// Called from the existing 3D engine for the embedded UKA view only.
// Keep recorded times and fractional projection onto a reference GPX separate.
export function reviewSeries(payload,route,length){
  if(!['are','salen','idre'].includes(route.race)||payload.route!==route.id||payload.hash!==route.sha256||
    !Array.isArray(payload.rows)||payload.rows.length<1||payload.rows.length>5)throw Error('Fel bana eller antal löpare');
  return payload.rows.map(({points,name,sex})=>{
    if(!(payload.manual&&/^[AB]$/.test(name))&&!/^[KM]\d{3,5}$/.test(name)||!Array.isArray(points)||points.length<2||
       points[0][0]!==0||points[0][1]!==0||points.at(-1)[0]!==1||
       !points.every(([d,t],i)=>Number.isFinite(d)&&Number.isSafeInteger(t)&&
         (!i||(points[i-1][0]<d&&points[i-1][1]<t))))throw Error('Ogiltiga mätpunkter');
    const row=points.map(([d,t])=>[d*length,t]);
    row.figure=sex==='K'?'woman':'man';
    return row;
  });
}
export function attachReview(payload,length,end,stops,colors) {
  const {rows,index,at,duration,camera}=payload;
  const get=id=>document.getElementById(id);
  const css=document.createElement('link');
  css.rel='stylesheet';css.href='../embedded.css?v=podium1';
  css.onload=()=>window.dispatchEvent(new Event('resize'));document.head.append(css);
  get('settings').nextElementSibling.classList.add('modelsPanel');
  const nav=get('play').parentElement;
  const timeSelect=document.createElement('select');
  timeSelect.setAttribute('aria-label','Uppspelningstid');
  timeSelect.add(new Option('Välj längd','0'));
  for(const n of [30,60,120,180])timeSelect.add(new Option(n+' sekunder',n));
  const select=get('speed');
  function speed(){
    if(!+timeSelect.value)return;
    const value=(end/+timeSelect.value).toFixed(4);
    select.querySelector('[data-custom]')?.remove();
    const opt=new Option(Math.round(+value)+'×',value);
    opt.dataset.custom='1';select.add(opt);select.value=value;
  }
  timeSelect.onchange=speed;
  select.onchange=()=>{timeSelect.value='0'};
  timeSelect.value=String(duration);speed();
  nav.insertBefore(timeSelect,select);
  const menu=get('stationJump');
  const names=new Map(payload.stops.map(([p,s])=>[p*length,s]));
  stops.forEach((s,i)=>{s.title=names.get(s.d)||s.title;s.displayName=s.title;menu.options[i+1].textContent=s.title});
  get('stationNote').textContent='Gula markörer visar kontrollernas ungefärliga läge på GPX-spåret. Välj en kontroll för att pausa strax före den. Klicka på en registrerad tid i tabellen för att hoppa till själva passeringen.';
  get('mode').textContent=payload.local?'Egna tider · uppskattade lägen':payload.manual?'Egna tider · jämn fart':stops.length?'Registrerade tider · uppskattade lägen':'Sluttider · jämn fart';
  const table=document.querySelector('.times table');
  if(table){
    rows.forEach((r,i)=>table.tHead.rows[0].cells[i+1].textContent=r.display||r.name);
    [...table.tBodies[0].rows].forEach((r,i)=>{if(stops[i-1])r.cells[0].textContent=stops[i-1].title});
  }
  if(payload.analysis){
    const summary=document.createElement('section');
    summary.className='analysisMini';
    const switcher=document.createElement('select');
    switcher.setAttribute('aria-label','Analys på kartan');
    ['Tid från start','Delsträckstid','Tempo på delsträckan','Totalplats vid kontroll','Tid efter främsta val','Deltid mot fältets median','Fart mot eget snitt','Hastighet på delsträckan','Tid efter fältets ledare','Plats på delsträckan'].forEach((label,i)=>(i!==4||rows.length>1)&&switcher.add(new Option(label,i)));
    const region=document.createElement('div'),heading=document.createElement('div');
    heading.textContent='Valda löpare';
    heading.append(switcher);summary.append(heading,region);nav.after(summary);
    const build=()=>{
      const table=document.createElement('table');
      const tr=table.createTHead().insertRow();tr.insertCell().textContent='Kontroll';
      rows.forEach((r,i)=>{const cell=tr.insertCell();cell.textContent=r.display||r.name;cell.style.color=colors[i]});
      const tbody=table.createTBody();
      for(const check of payload.analysis){
        const line=tbody.insertRow();line.insertCell().textContent=check.name;
        check.data.forEach(({t,values},i)=>{
          const cell=line.insertCell(),value=values[+switcher.value];
          if(!t||value==='–'){cell.textContent='–';return}
          const jump=document.createElement('button');jump.textContent=value;
          jump.onclick=()=>{
            get('follow').value=String(i);get('follow').onchange();
            get('time').value=String(t);get('time').oninput();get('stage').scrollIntoView();
          };
          cell.append(jump);
        });
      }
      region.replaceChildren(table);
    };
    switcher.onchange=build;build();
    document.querySelector('.times').hidden=true;
  }
  // Keep the map and transport controls together. Secondary tools stay within reach.
  const tools=document.createElement('div');tools.hidden=true;
  tools.className='extraControls';
  const extra=document.createElement('div');
  tools.append(extra);
  const short=document.createElement('button');
  short.type='button';short.textContent='Fler reglage';short.setAttribute('aria-expanded','false');
  tools.id='moreOptions';short.setAttribute('aria-controls',tools.id);
  nav.after(tools);
  extra.append(get('reset'),timeSelect,get('steep').closest('label'));
  nav.append(short);
  short.onclick=()=>{
    tools.hidden=!tools.hidden;
    short.setAttribute('aria-expanded',String(!tools.hidden));
    short.textContent=tools.hidden?'Fler reglage':'Färre reglage';
    if(!tools.hidden)tools.scrollIntoView({block:'nearest'});
    else stage.scrollIntoView({block:'start'});
  };
  const full=document.createElement('div');
  full.className='raceViewport';
  const stage=get('stage');
  stage.before(full);
  full.append(stage,get('stations'),get('courseProfile'),get('time'),nav);
  const analysis=document.querySelector('.analysisMini');
  if(analysis){
    const sheet=document.createElement('details'),heading=document.createElement('summary');
    heading.textContent='Mellantider och analys';
    sheet.className='splitSheet';analysis.before(sheet);sheet.append(heading,analysis);
  }
  // On short screens keep the profile accessible just below the playback row.
  const compact=matchMedia('(max-height:520px)');
  const profile=get('courseProfile');
  function placeProfile(){
    if(compact.matches)tools.after(profile);
    else get('time').before(profile);
  }
  compact.addEventListener('change',placeProfile);placeProfile();
  const resize=new ResizeObserver(()=>window.dispatchEvent(new Event('resize')));
  resize.observe(get('layers'));
  window.addEventListener('pagehide',()=>resize.disconnect(),{once:true});
  if(['chase','flight','map'].includes(camera))get('camera').value=camera;
  const follow=get('follow');
  follow.value=rows.length>1&&!at?'group':String(index);
  if(at>0){get('time').value=String(at);get('time').oninput()}
  // Draw all participants on the same elevation trace, even when following one.
  let marks;
  function paint(racers){
    const graph=document.querySelector('#courseProfile .graph');
    if(!graph)return;
    marks??=rows.map((r,i)=>{
      const marker=document.createElement('b');
      marker.className='onTrace';marker.style.background=colors[i];marker.textContent=i+1;
      marker.title=r.display||r.name;graph.prepend(marker);return marker;
    });
    for(const {i,d} of racers){
      marks[i].style.left=(100*d/length)+'%';
      marks[i].style.top=(2+Math.min(17,Math.max(9,(graph.clientHeight-20)/2))*(i%3))+'px';
    }
  }
  window.frameElement.dispatchEvent(new Event('ukaReady'));
  return paint;
}
