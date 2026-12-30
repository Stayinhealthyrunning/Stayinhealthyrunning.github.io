import {replayRows,field,rank,tm,signed,pace,fmt} from './field.js?v=fjall2';
import {esc} from './charts.js?v=fjall2';
import {personalInsights} from './personal.js?v=fjall2';
let openDialog;
export function openTrack(edition,results,{index=0,at=0,duration=0,camera='flight',name='Kartduell',manual=null}={}){
  openDialog?.close();
  const box=document.getElementById('map-duel');
  const dialog=document.createElement('dialog');
  openDialog=dialog;
  dialog.setAttribute('aria-label',name+' i 3D');
  dialog.innerHTML=`<div class="mapHeading"><div><strong>${esc(name)} · ${edition.label} · ${edition.year}</strong><div class="note">${edition.local?'Egna tider i webbläsaren':manual?'Egna sluttider, jämn fart':edition.measured?'Registrerade tider vid kontroller och mål':'Endast sluttider, jämn fart'} · Uppskattade lägen på GPX ${edition.track.year}${+edition.track.year!==+edition.year?' · annan banversion':''}</div></div><button autofocus>Stäng karta</button></div><div class="mapStage"><p role="status">Laddar referensspåret …</p></div>`;
  const stage=dialog.querySelector('.mapStage'),note=stage.firstElementChild,frame=document.createElement('iframe');
  frame.title='Fjällopp · 3D och synkroniserad höjdprofil';
  frame.hidden=true;
  const params=new URLSearchParams({spar:edition.track.id,ar:String(edition.track.year),kamera:'helikopter',hastighet:'30',analys:'1',v:'tempo30'});
  const src='/fjall/terrain/?'+params;
  const group=field(edition);
  const runners=manual?manual.map((t,i)=>({name:'AB'[i],points:[[0,0],[1,t]]})):replayRows(edition,results);
  const analysis=manual?null:edition.stops.slice(1).map((name,i)=>{
    const at=i+1,valid=results.map(r=>r.pass[at]).filter(Number.isFinite);
    return {name,data:results.map(r=>{
      const t=r.pass[at],leg=r.seg[i],reference=group.legs[i];
      return {t,values:[tm(t),tm(leg),pace(leg,reference.km),t?rank(t,group.stations[at].all):'–',
        t?signed(t-Math.min(...valid)):'–',leg&&reference.values.length>=5?signed(leg-reference.median):'–',
        leg?fmt(reference.retention(r))+' %':'–',leg?pace(leg,reference.km,true):'–',
        t?signed(t-Math.min(...group.stations[at].all)):'–',leg?rank(leg,reference.values):'–']};
    })};
  });
  const personal=!manual&&results.length===1?personalInsights(edition,results[0],group):null;
  frame.ukaReview={personal,manual:!!manual,local:!!edition.local,analysis,route:edition.track.id,hash:edition.track.profile.hash,rows:runners,
    stops:edition.stops.map((s,i)=>[edition.x[i]/edition.km,s]),index,at,camera,duration,year:edition.year};
  function failed(){
    if(!dialog.open)return;
    frame.remove();note.hidden=false;note.textContent='Det gick inte att starta 3D-kartan. ';
    const retry=document.createElement('button');retry.textContent='Försök igen';retry.onclick=()=>openTrack(edition,results,{index,at,duration,camera,name,manual});note.append(retry);
  }
  const timer=setTimeout(failed,65000);
  frame.addEventListener('ukaReady',()=>{
    clearTimeout(timer);
    note.hidden=true;frame.hidden=false;
    frame.contentWindow.dispatchEvent(new Event('resize'));
  },{once:true});
  frame.addEventListener('ukaFailure',()=>{clearTimeout(timer);failed()},{once:true});
  dialog.addEventListener('close',()=>{clearTimeout(timer);frame.remove();dialog.remove();if(dialog===openDialog)openDialog=null},{once:true});
  dialog.querySelector('button').onclick=()=>dialog.close();
  box.append(dialog);dialog.showModal();frame.src=src;stage.append(frame);
}
export const course={open:openTrack};
