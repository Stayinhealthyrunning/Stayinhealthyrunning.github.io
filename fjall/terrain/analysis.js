import {events,selectCourse,courseURL,editionTitle} from './race-courses.js';
import {indexRoute} from './replay.js';
import {clock,interpolate} from './duel-times.js';

const $=id=>document.getElementById(id);
const km=d=>(d/1000).toLocaleString('sv-SE',{maximumFractionDigits:2})+' km';
const el=(tag,text)=>{
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
};

export function bindEdition(race,tracks,params){
  for(const [key,event] of Object.entries(events)){
    const a=el('a',event.name);
    a.href='/'+event.slug+'/';
    if(key===race)a.setAttribute('aria-current','page');
    $('raceNav').append(a);
  }
  const route=selectCourse(race,tracks,params);document.querySelector('h1').textContent=events[race].name;
  const local=tracks.filter(t=>t.race===race);
  const years=[...new Set(local.map(t=>t.year))].sort().reverse();
  for(const year of years)$('edition').add(new Option(year,year));
  $('edition').value=route.year;
  const courses=local.filter(t=>t.year===route.year);
  for(const t of courses)$('route').add(new Option(editionTitle(t),t.id));
  $('route').value=route.id;
  function change(t){
    const settings={hastighet:$('speed').value,ar:t.year};
    const camera={map:'karta',flight:'helikopter'}[$('camera').value];
    if(camera)settings.kamera=camera;
    location.assign(courseURL(race,t.id,settings));
  }
  $('edition').onchange=()=>{
    const choices=local.filter(t=>t.year===$('edition').value);
    change(choices.find(t=>editionTitle(t)===editionTitle(route))||
           choices.find(t=>t.id===events[race].first)||choices[0]);
  };
  $('route').onchange=()=>change(courses.find(t=>t.id===$('route').value));
  $('routeLength').textContent=km(indexRoute(route.segments).length)+' enligt GPX';
  $('courseNote').textContent=route.source;
  if(race==='uka'&&!params.has('analys')){
    const link=el('a','Öppna UKA PAIN med resultat och kartduell');
    link.href='/uka-pain-splits/?ar=2026&distans='+route.id.split('-')[2].replace('161','100mi');
    $('courseNote').append(el('br',''),link);
  }
  document.title=events[race].name+' · '+route.name+' | Loppanalys';
  return route;
}

// Seek to a distance for the followed runner or the first to reach it.
export function timeAt(rows,d,follow){
  if(follow==='leader'||follow==='group')return Math.min(...rows.map(row=>interpolate(row,d,0)));
  return interpolate(rows[Number(follow)],d,0);
}

export function profileHeight({dm,step},length,d){
  const i=Math.min(dm.length-2,Math.floor(d/step));
  return (dm[i]+(dm[i+1]-dm[i])*(d-i*step)/Math.min(step,length-i*step))/10;
}

export function attachAnalysis(route,length,colors,seek){
  let rows,marker,readout,profile,last=-1;
  const box=$('courseProfile');
  const times=el('details','');
  times.className='times';
  $('picker').before(times);
  function results(data,identities,mode){
    rows=data;
    times.replaceChildren(el('summary','Tider och mellantider · '+mode));
    const table=el('table','');
    const header=table.createTHead().insertRow();
    header.append(el('th','Passering'));
    data.forEach((row,i)=>{
      const number=(identities?.[i]??i)+1;
      const th=el('th','L'+number);
      th.style.color=colors[i];
      th.title='Löpare '+number;
      header.append(th);
    });
    const body=table.createTBody();
    const points=[...new Set(data.flatMap(row=>row.map(([d])=>d)))].sort((a,b)=>a-b);
    const lookup=data.map(row=>new Map(row));
    // Simulations have dense interpolation knots, not timing stations.
    const shown=mode.startsWith('Simulerade')?[0,length]:points;
    for(const d of shown){
      const tr=body.insertRow();
      const th=el('th',d===0?'Start':d===length?'Mål':km(d));
      th.scope='row';
      tr.append(th);
      for(const [index,row] of lookup.entries()){
        const td=tr.insertCell();
        if(!row.has(d)){td.textContent='–';continue}
        const button=el('button',clock(row.get(d)));
        button.onclick=()=>{
          $('follow').value=String(index);
          $('follow').onchange();
          seek(row.get(d));
          $('stage').scrollIntoView({block:'start'});
        };
        td.append(button);
      }
    }
    const wrap=el('div','');
    wrap.append(table);
    times.append(el('p','Tid från start för valda löpare. Välj en tid för att följa löparen vid passeringen.'),wrap);
  }
  function position(d){
    if(!marker||Math.round(d)===last)return;
    last=Math.round(d);
    const pct=d/length*100;
    marker.style.left=pct+'%';
    readout.textContent=km(d)+' · '+Math.round(profileHeight(profile,length,d))+' m';
    $('scrub').value=String(d);
  }
  async function load(){
    const res=await fetch('profiles/'+route.id+'.json');
    if(!res.ok)throw Error();
    profile=await res.json();
    const {dm,step,hash}=profile;
    if(hash!==route.sha256||dm.length!==Math.ceil(length/step)+1||!dm.every(Number.isFinite))throw Error();
    const coarse=route.race==='uka';
    const min=Math.min(...dm), max=Math.max(...dm);
    $('elevationRange').textContent=(coarse?'Cirka ':'')+Math.round(min/10)+'–'+Math.round(max/10)+' m ö.h.';
    const title=el('div','');
    readout=el('output','');
    title.append(el('strong',coarse?'Höjdöversikt':'Höjdprofil'),readout);
    const graph=el('div','');
    graph.className='graph';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 1200 90');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d','M0 94 '+dm.map((z,i)=>'L'+(1200*Math.min(i*step/length,1)).toFixed(2)+' '+(83-78*(z-min)/(max-min||1)).toFixed(1)).join(' ')+' L1200 94Z');
    svg.append(path);
    marker=el('i','');
    const scrub=el('input','');
    Object.assign(scrub,{type:'range',id:'scrub',min:0,max:length,step:'any',value:0});
    scrub.setAttribute('aria-label','Gå till avstånd längs banan i meter');
    scrub.oninput=()=>seek(timeAt(rows,+scrub.value,$('follow').value));
    graph.append(svg,marker,scrub);
    const axis=el('div','');
    for(let i=0;i<=4;i++)axis.append(el('span',i===0?'Start':i===4?'Mål':km(i*length/4)));
    const note=coarse?'Copernicus GLO-30 · ytmodell, EGM2008 · förenklat höjdnät cirka 250 m.':
      'Lantmäteriets markhöjdmodell · 1 m, RH2000 · prov var 10:e meter.';
    box.replaceChildren(title,graph,axis,el('small',note+' Dra i profilen för att spola. Vid gruppföljning visas ledaren.'));
    box.hidden=false;
    position(0);
  }
  load().catch(()=>{
    marker=null;
    box.textContent='Höjdprofilen kunde inte verifieras för den här banan.';
    box.hidden=false;
  });
  return {results,position};
}

