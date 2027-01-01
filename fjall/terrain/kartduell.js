import {courseFor,checkpoints,approachTime,checkpointStatus,paintCheckpoints} from './duel-checkpoints.js';
import {attachControls,figurePicker} from './duel-controls.js?v=zoom80';
import {flightRadius,fitsDetail,crownOpacity,hiddenCrownWidth} from './helicopter-lod.js';
import {trackingMap,mapKey,kilometres} from './tracking-map.js';
import {terrainCamera,sweep,turn,groupFlightScale} from './flight.js';
import {singleFile,numberRows,packScale,paintPositions} from './duel-markers.js';
import {ahead,nextCell} from './duel-window.js';
import {attachList} from './duel-list.js';
import {loadWindow} from './terrain-window.js?v=mobile3';
import {createOrbit} from './orbit.js';
import {drawSki} from './ski.js';
import {clock,interpolate,simulate,timelines} from './duel-times.js';
const $=id=>document.getElementById(id);
const colors=['#ff765d','#50dcff','#ffdb52','#db9cff','#77f5ab'];
// Keep paths and sprites on a CPU-backed transparent overlay. The GPU
// composites it over terrain without copying a WebGL surface every frame.
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
const radians=Math.PI/180;
import {athlete,drawNumbers,finishFlag} from './runners.js';
async function start(){
  const tracks=await (await fetch('spar.json')).json();
  if(new URLSearchParams(location.search).get('spar')?.startsWith('idre-')){
    const current=await fetch('idre-2026.json');
    if(current.ok)tracks.unshift(...await current.json());
  }
  const params=new URLSearchParams(location.search);
  const page=$('analysis') ? await import('./analysis.js?v=idre26') : null;
  const id=params.get('spar'),selected=tracks.find(t=>t.id===id);
  if(!selected)throw Error('Välj en bana från loppets sida');
  $('analysis').dataset.race=selected.race;
  const route=page ? page.bindEdition($('analysis').dataset.race,tracks,params) : tracks.find(r=>r.id===id);
  if(!route)throw Error('Okänt GPX-spår');
  const names={uka:'UKA PAIN'};
  if(!page)for(const r of tracks)$('route').add(new Option(names[r.race]+' · '+r.name,r.id));
  $('route').value=route.id;
  if(new URLSearchParams(location.search).get('kamera')==='helikopter')$('camera').value='flight';
  if(params.get('kamera')==='karta')$('camera').value='map';
  if([...$('speed').options].some(o=>o.value===params.get('hastighet')))$('speed').value=params.get('hastighet');
  const matched=false;
  $('recorded').hidden=!matched;
  if(!page)$('route').onchange=()=>{
    const params=new URLSearchParams({spar:$('route').value});
    if($('camera').value==='flight')params.set('kamera','helikopter');
    if($('camera').value==='map')params.set('kamera','karta');
    if($('follow').value==='leader')params.set('folj','ledaren');
    params.set('hastighet',$('speed').value);
    location.search=params;
  };
  const selector='/'+({idre:'idre-fjallmaraton-splits',are:'fjallmaraton-arefjallen-splits',salen:'fjallmaraton-salen-splits'})[route.race]+'/';
  $('back').href=selector;
  if(page)$('overviewLink').href=selector;
  const compact=params.get('mobil')==='1'||matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const {routeIndex:track,relief,original,crowns,gx,gy,px,py,tile,loadPatch,ski,m}=await loadWindow(route,{illustration:true,compact});
  $('ortho').textContent=m.scene+' · '+m.date+' · '+m.source_m.map(v=>Math.round(v*100)).join('/')+' cm/pixel i källan · cirka 1,25 m/pixel i detaljrutor';
  const atlas=await trackingMap(route.race,ski.network,m);
  let mode='near',lift=0,fromAngle=0;
  // Single-canvas recording fixtures need the composited bitmap.
  const orbit=createOrbit(params.has('capture')?null:$('layers')),length=track.length;
  const points=route.segments.flat();
  const bounds=[0,1].map(i=>points.reduce(([min,max],p)=>[Math.min(min,p[i]),Math.max(max,p[i])],[Infinity,-Infinity]));
  const middle=bounds.map(([min,max])=>(min+max)/2);
  const longitude=Math.cos(middle[1]*radians);
  const tileMetres=111195*Math.min((gx(tile)-gx(0))*longitude,gy(0)-gy(tile));
  let music;
  let data,elapsed=0,end,playing=false,zoom=0,angle,last,request,patch,key='',pending='',overview=true;
  function refresh(){
    cancelAnimationFrame(request);
    request=requestAnimationFrame(draw);
  }
  // A queued frame, texture callback or resize can still draw after pause.
  // Keep the current flight state until playback or a new view is requested.
  let paused=false;
  function stop(hold=false){
    paused=hold;
    playing=false;last=undefined;music?.(false,elapsed===0);
    $('play').textContent=elapsed>=end?'Spela igen':elapsed||zoom?'Fortsätt':'Start';
  }
  const groundPitch=terrainCamera();
  let flightTime=0,pitch,stride=0,figures;
  function reset(){
    mode='near';lift=0;figures=undefined;stride=0;flightTime=0; pitch=undefined;angle=undefined;
    elapsed=zoom=0;overview=true;angle=undefined;stop();refresh();
  }
  let labels,identities,models,stops,standings,reviewFrame,updateInsights;
  const review=params.get('analys')==='1'&&window.frameElement?.ukaReview;
  const integration=review?await import('../replay.js?v=fjall2'):null;
  const analysis=page?.attachAnalysis(route,length,colors,seconds=>{
    $('time').value=seconds;
    $('time').oninput();
  });
  const jump=$('stationJump'),showStops=$('showStations'),strip=$('stations');
  function showControls(){
    strip.hidden=!stops.length||!showStops.checked;
    showStops.disabled=!stops.length;
    $('stationNote').hidden=!stops.length;
    refresh();
  }
  showStops.onchange=showControls;
  function goToControl(station){
    if(!station)return;
    $('time').value=approachTime(station,data,$('follow').value);
    $('time').oninput();
    jump.selectedIndex=0;
  }
  jump.onchange=()=>goToControl(stops[jump.selectedIndex-1]);
  const chooseFigures=figurePicker($('models'),refresh);
  // The embedded frame is hidden while loading. Measure the host page
  // so its temporary zero width does not zoom out desktop replays.
  const mobileZoom=params.get('mobil')==='1'||(review?window.parent:window)
    .matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const controls=attachControls(canvas,key=>{
    if(key!=='size'&&key!=='numbers'){
      if(overview||zoom<1){overview=false;zoom=1;angle=undefined}
      if(key!=='zoom')pitch=undefined;
      if(key==='reset'){flightTime=0;angle=undefined;lift=0;mode='near'}
    }
    if(key==='size')figures=undefined;
    refresh();
  },mobileZoom);
  function setData(results,numbers,demo,recorded=false){
    $('sourceNote').hidden=!recorded;
    identities=recorded&&numbers?numbers.map(n=>Number(n.slice(1))-1):null;
    labels=identities?identities.map(i=>'Löpare '+(i+1)):numbers;
    data=results||simulate(+$('count').value,length);
    models=chooseFigures(data,labels,colors);
    // Keep each runner's DOM nodes for the entire race, even at overtakes.
    standings=data.map((_,i)=>{
      const row=document.createElement('div'),bib=document.createElement('b');
      const distance=document.createElement('span'),time=document.createElement('span');
      bib.style.background=colors[i];
      bib.textContent=(identities?.[i]??i)+1;
      row.append(bib,labels?.[i]||'Löpare '+(i+1),distance,time);
      return {row,distance,time,rank:i};
    });
    $('rows').replaceChildren(...standings.map(r=>r.row));
    stops=checkpoints(route,track,data,!results||demo);
    jump.options.length=0;
    jump.add(new Option('Gå till kontroll …',''));
    for(const s of stops)jump.add(new Option(s.title,String(s.d)));
    showControls();
    $('count').disabled=!!results;$('count').value=data.length;
    $('mode').textContent=recorded?'Chipptider · uppskattade lägen':numbers?(demo?'Simulerade tider · uppskattade lägen':'Tidsfil · uppskattade lägen'):results?'Egna tider · uppskattade lägen':'Simulerade tider';
    $('error').textContent='';
    end=Math.max(...data.map(row=>row.at(-1)[1]));
    // The slider steps by tenths. Make the actual finish reachable for
    // simulated rows whose last timestamp falls between two steps.
    $('time').max=Math.ceil(end*10)/10;
    $('follow').options.length=1;
    $('follow').add(new Option('Ledaren','leader'));
    data.forEach((_,i)=>$('follow').add(new Option(labels?.[i]||'Löpare '+(i+1),i)));
    analysis?.results(data,identities,review?(review.local?'Egna tider · referensspår':review.manual?'Egna tider · jämn fart':route.id.startsWith('idre-2026-')&&review.year==2026?'Registrerade tider · officiell GPX 2026':'Registrerade tider · referensspår'):$('mode').textContent);
    reset();
  }
  let windows,requestedRadius,wider;
  let generation=0,failed='',retryAt=0,failures=0;
  let queue=Promise.resolve();
  function release(item){
    if(compact&&item?.photo?.getContext)item.photo.width=item.photo.height=0;
  }
  function requestPatch(x,y,radius){
    if(!compact)return loadPatch(x,y,true,radius);
    // Keep at most one new canvas alongside the visible texture. Drop
    // superseded slider positions before allocating their canvases.
    const token=generation;
    const job=queue.then(()=>token===generation?loadPatch(x,y,true,radius,failures>0):undefined);
    queue=job.then(()=>{},()=>{});
    return job;
  }
  function detail(center,target,radius,preloadWide){
    const x=Math.floor(px(center[0])/tile),y=Math.floor(py(center[1])/tile),next=x+','+y;
    describe('focusCell',next);
    if(requestedRadius!==radius){
      requestedRadius=radius;
      windows=radius===2&&wider?wider:radius?ahead((u,v)=>requestPatch(u,v,radius)):null;
      wider=null;
      generation++;pending='';
    }
    if(!radius)return false;
    const id=radius+'/'+next;
    if(failed&&failed!==id){failed='';failures=0}
    if(failed&&performance.now()<retryAt){
      // Invalidate a request for a different cell if we crossed back.
      if(pending){pending='';generation++}
      return false;
    }
    const current=key===next&&patch?.radius===radius;
    if(current&&pending){pending='';generation++}
    if(!current&&pending!==next){
      pending=next;
      const token=++generation,item=windows.take(x,y);
      if(item.value){failed='';failures=0;patch=item.value;key=next;pending='';return true}
      item.promise.then(result=>{
        if(token!==generation||pending!==next){release(result);return}
        if(!result)return;
        release(patch);
        failed='';failures=0;patch=result;key=next;pending='';refresh();
      },error=>{
        if(token!==generation||pending!==next)return;
        // The global height mesh and texture are already available.
        // Leave the playback clock, camera and user pause state alone.
        pending='';failed=id;
        retryAt=performance.now()+Math.min(30000,2000*2**Math.min(4,failures++));
        console.warn('Kartduell: detaljruta',id,error);
        refresh();
      });
    }
    if(!preloadWide)wider=null;
    if(playing&&!overview&&current&&!compact){
      const [u,v]=nextCell(d=>{
        const point=track.position(Math.min(length,d));
        return [Math.floor(px(point[0])/tile),Math.floor(py(point[1])/tile)];
      },target);
      if(u!==x||v!==y){
        const upcoming=windows.prepare(u,v);
        if(upcoming&&zoom===1)orbit.stage(upcoming.photo);
      }else if(preloadWide){
        // Near a cell edge the next cell takes precedence. Otherwise
        // stage the second ring before the camera needs it.
        wider??=ahead((a,b)=>loadPatch(a,b,true,2));
        const wide=wider.prepare(x,y);
        if(wide)orbit.stage(wide.photo);
      }
    }
    return current;
  }

  // Diagnostic attributes are read by playback tests. Skip redundant
  // DOM writes for the many frames which share a tile and height source.
  function describe(name,value){
    const text=String(value);
    if(canvas.dataset[name]!==text)canvas.dataset[name]=text;
  }
  function setText(el,text){
    if(el.textContent!==text)el.textContent=text;
  }
  function draw(now){
    const dt=paused||last===undefined?0:Math.min(.2,(now-last)/1000);
    last=now;
    const live=playing||paused;
    if(playing){
      if(zoom===1)stride+=dt;
      if(!overview)zoom=Math.min(1,zoom+dt/3);
      if(zoom===1||overview)elapsed=Math.min(end,elapsed+dt*Number($('speed').value));
      // Match the clock when floating-point accumulation misses an exact
      // chip second by less than half a microsecond. Preserve fractional ends.
      if(elapsed<end && Math.abs(elapsed-Math.round(elapsed))<5e-7)
        elapsed=Math.min(end,Math.round(elapsed));
      if(elapsed>=end)stop();
    }
    const blend=overview?0:zoom*zoom*(3-2*zoom);
    const racers=data.map((row,i)=>({i,d:interpolate(row,elapsed,1),finish:row.at(-1)[1]}));
    racers.sort((a,b)=>b.d-a.d||(a.d===length?a.finish-b.finish:a.i-b.i));
    const lead=racers[0],gap=lead.d-racers.at(-1).d;
    const group=$('follow').value==='group';
    const tracked=group||$('follow').value==='leader'?lead:racers.find(r=>r.i===+$('follow').value);
    analysis?.position(tracked.d);
    reviewFrame?.(racers);
    updateInsights?.(elapsed);
    const target=group?lead.d-gap/2:tracked.d;
    const flight=$('camera').value==='flight'&&!overview;
    if(flight&&playing&&zoom===1)flightTime+=dt;
    const a=track.position(target-(flight?125:45)),b=track.position(target+(flight?225:95));
    const heading=Math.atan2(-(b[0]-a[0])*longitude,b[1]-a[1])/radians;
    const aim=heading+(flight?sweep(flightTime):0);
    if(angle===undefined||!live||zoom<1)angle=aim;
    else if(flight)angle=turn(angle,aim,dt);
    else angle+=(((heading-angle)%360+540)%360-180)*Math.min(1,dt*3);
    const focus=track.position(target);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const fit=Math.min((w-55)/((bounds[0][1]-bounds[0][0])*111195*longitude),(h-85)/((bounds[1][1]-bounds[1][0])*111195));
    const near=Math.min(w/245,h/190,Math.min(w,h)*.61/Math.max(1,group?gap:1));
    // Sweep in azimuth, not by repeatedly crossing a texture threshold.
    const widen=flight?1.36:1;
    const manual=$('camera').value==='map'&&!overview;
    const previous=mode;
    const framing=(flight&&group?groupFlightScale(w,h,gap,widen,tileMetres):near/widen)*controls.zoom;
    // Follow and helicopter need the same detail windows at ALL zoom levels.
    const adaptive=!overview&&!manual;
    const preferredRadius=adaptive?flightRadius(w,h,framing,tileMetres,requestedRadius):1;
    mode=manual||!preferredRadius?'map':preferredRadius>1?'wide':'near';
    const distant=mode==='map';
    if(previous!=='map'&&distant)fromAngle=controls.bearing??angle;
    if(manual||overview||!live||blend<1)lift=distant?1:0;
    else lift=Math.max(0,Math.min(1,lift+(distant?1:-1)*dt/1.35));
    const amount=lift*lift*(3-2*lift);

    const mapScale=Math.min(w/2000,h/1200,.62*Math.min(w,h)/Math.max(1,group?gap:1))*controls.zoom;
    const desiredScale=framing*Math.pow(mapScale/framing,amount);
    let scale=fit*Math.pow(desiredScale/fit,blend);
    const center=middle.map((v,i)=>focus[i]+(v-focus[i])*(1-blend)**4);
    // Select 3x3, 5x5, 7x7 or 9x9 according to the actual camera footprint.
    // Keep an already-loaded registered mosaic while the next one arrives.
    const radius=distant||overview?0:preferredRadius;
    const prefetch=adaptive&&radius===1&&.55*Math.hypot(w,h)/framing>tileMetres*.78;
    const ready=detail(focus,target,radius,prefetch);
    // Keep using the preceding mosaic if it still covers the full screen.
    let local=Boolean(adaptive&&patch&&blend>.9&&fitsDetail(patch,center,w,h,scale)&&(patch.coverage??1)>0);
    // A cold tile load must not force a sudden top-down camera switch.
    // Only the explicit map camera or a genuinely very dispersed field does.
    const tracking=distant||lift>0;
    describe('requestedRadius',String(radius));
    describe('detailCoverage',local?String(patch.coverage??1):'0');
    if(tracking)local=false;
    const flat=tracking&&(amount===1||lift===0);
    if(flat&&blend===1)scale=mapScale;
    describe('tracking',flat?'map':tracking?'transition':'');
    describe('radius',local?patch.radius:0);
    describe('tile',local?key:'');
    describe('overlap',local&&!ready?'1':'0');
    const terrain=local?patch:relief;
    // Report the actual height source; leave v68 camera and graphics intact.
    let elevationNote=document.getElementById('elevation-source');
    if(!elevationNote){
      elevationNote=document.createElement('small');elevationNote.id='elevation-source';
      const status=document.getElementById('status');
      if(status)status.parentElement.insertAdjacentElement('afterend',elevationNote);
    }
    setText(elevationNote,terrain.heightSource||'Copernicus GLO-30 · DSM · EGM2008');
    describe('heightSource',terrain.heightSource||'legacy');

    const turnFrom=distant?fromAngle:(controls.bearing??angle);
    const north=360*Math.round(turnFrom/360);
    const bearing=flat?0:tracking?(turnFrom+(north-turnFrom)*amount)*blend:turnFrom*blend;
    const exaggeration=1+blend*(Number($('steep').value)-1);
    let tilt=0;
    if(!flat&&blend>0){
      const desired=blend*(controls.tilt??(flight?53:54));
      // Look ahead by real playback time. A slow runner at 1× requires
      // much less lead distance than a pack racing through a descent at 45×.
      const future=elapsed+Number($('speed').value);
      const advance=({i,d})=>interpolate(data[i],future,1)-d;
      const speed=group?Math.max(...racers.map(advance)):advance(tracked);
      pitch=groundPitch({terrain,track,center,target,bearing,vertical:exaggeration,speed,
        frame:local?[w*.55/scale,h*.55/scale]:null,desired,
        group:group&&blend===1?racers:null,previous:live&&blend===1?pitch:undefined,dt});
      tilt=pitch;
    }else pitch=undefined;
    if(tracking)tilt=flat?0:tilt*(1-amount);
    controls.observe(bearing,tilt);
    describe('tilt',tilt.toFixed(2));
    describe('bearing',bearing.toFixed(2));
    g.clearRect(0,0,w,h);
    const texture=local?patch.photo:!tracking?original:flat?atlas.image:atlas.transition();
    const project=orbit(g,terrain,center,scale,bearing,tilt,texture,exaggeration);
    if(flat)atlas.paint(g,project,w,h,scale);
    if(local){
      const trees=project.visibleTrees(hiddenCrownWidth);
      const batched=project.paintCrowns(trees,crowns,scale,crownOpacity);
      if(!batched)for(const [x,y,i,size] of trees){
        const width=size*scale;
        const alpha=crownOpacity(width);
        if(alpha<=0)continue;
        g.globalAlpha=alpha;
        g.drawImage(crowns,i%5*256,Math.floor(i/5)*256,256,256,x-width/2,y-width*1.4,width,width*1.4);
      }
      g.globalAlpha=1;
      if(patch.skiScene)drawSki(g,patch.skiScene.features,project,gx,gy,scale,tilt*radians);
    }
    g.beginPath();
    project.trace(g,route.segments);
    g.lineJoin='round';g.strokeStyle='#18221fc9';g.lineWidth=5;g.stroke();
    g.strokeStyle='#fff0c1';g.lineWidth=2.5;g.stroke();
    let pins=[];
    if(!strip.hidden){
      const status=checkpointStatus(stops,racers,$('follow').value,elapsed,Number($('speed').value),labels);
      const style=status.passed?'passed':status.stop?.water?'water':'';
      if(strip.className!==style)strip.className=style;
      setText($('stationTitle'),status.main);
      setText($('stationDistance'),elapsed>=end?'I mål':status.detail);
      pins=paintCheckpoints(g,project,stops,status,w,h,overview);
    }
    const dots=racers.map(({i,d})=>{
      const [x,y]=project(track.position(d));
      return {i,x,y};
    });
    if(flat){
      kilometres(g,project,track,[...pins,...dots.map(p=>[p.x,p.y])],w,h,scale);
      mapKey(g,w,h,scale);
    }
    figures=singleFile(racers,scale,blend,Math.min(w,h),figures,playing?dt:0,length,controls.size);
    const bodyScale=controls.size*(group?packScale(racers):1);
    const actors=racers.map(({i,finish},rank)=>{
      const {at,d}=figures[i];
      let {x,y}=dots[rank];
      if(!overview&&!tracking&&bodyScale&&d!==at)[x,y]=project(track.position(at));
      return {x,y,i,at,finish};
    });
    if(elapsed>=lead.finish){
      const [x,y]=project(track.position(length));
      finishFlag(g,x,y,!tracking&&blend>.7);
    }
    // Paint the nearest figure last, so a tight pack can overlap naturally.
    for(const {x,y,i,at,finish} of actors.sort((a,b)=>a.y-b.y)){
      if(!bodyScale||tracking||elapsed>=finish)continue;
      const before=track.position(at-9),after=track.position(at+9);
      const direction=Math.atan2(-(after[0]-before[0])*longitude,after[1]-before[1]);
      athlete(g,x,y,identities?.[i]??i,colors[i],stride,blend,bearing*radians-direction,elapsed>0&&elapsed<finish,bodyScale,models[i]);
    }
    if(controls.numbers)drawNumbers(g,numberRows(actors,!tracking&&blend>.7&&bodyScale>0,w,h,bodyScale),colors,identities);
    paintPositions(g,dots,colors,tracking||overview||!bodyScale?1:bodyScale);
    $('time').value=elapsed===end?$('time').max:elapsed;setText($('clock'),clock(elapsed));
    setText($('distance'),((analysis?tracked:lead).d/1000).toFixed(2).replace('.',',')+' / '+(length/1000).toFixed(2).replace('.',',')+' km');
    let reordered=false;
    racers.forEach((r,rank)=>{
      const delta=Math.max(0,Math.min(elapsed,r.finish)-interpolate(data[lead.i],r.d,0));
      const behind=r.i===lead.i?'Leder':'+'+clock(Math.round(delta)).replace(/^00:/,'');
      const result=r.finish===lead.finish?'Mål':behind;
      const item=standings[r.i];
      if(item.rank!==rank){item.rank=rank;reordered=true}
      setText(item.distance,elapsed>=r.finish?result:Math.round(lead.d-r.d)+' m');
      setText(item.time,elapsed>=r.finish?clock(r.finish):elapsed===0?'Start':behind);
    });
    if(reordered)$('rows').replaceChildren(...racers.map(r=>standings[r.i].row));
    setText($('view'),overview?'Följvy':'Översikt');
    setText($('status'),(overview?'Ovanifrån':tracking?'Kartföljning':(flight?'Helikopter':'Följvy')+(local?(patch.mobile?' · detaljkarta mobil':' · detaljkarta'):failed?' · grundkarta':''))+' · '+canvas.dataset.renderer);
    if(playing)refresh();
  }
  $('play').onclick=()=>{
    if(playing){stop(true);return}
    if(elapsed>=end)reset();
    if(elapsed===0)overview=false;
    paused=false;playing=true;last=undefined;music?.(true);$('play').textContent='Pausa';refresh();
  };
  $('reset').onclick=reset;
  $('time').oninput=()=>{mode='near';lift=0;figures=undefined;elapsed=Math.min(end,+$('time').value);zoom=1;overview=false;stop();refresh()};
  $('view').onclick=()=>{paused=false;overview=!overview;zoom=overview?0:1;refresh()};
  $('follow').onchange=()=>{paused=false;lift=0;mode='near';overview=false;zoom=1;angle=undefined;refresh()};
  $('camera').onchange=()=>{controls.mode();angle=undefined;paused=false;lift=0;mode='near';flightTime=0;pitch=undefined;refresh()};
  $('steep').onchange=refresh;
  $('count').onchange=()=>setData();
  $('demo').onclick=()=>setData();
  $('apply').onclick=()=>{try{setData(timelines($('results').value,length))}catch(e){$('error').textContent=e.message}};
  window.addEventListener('resize',refresh);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop(true)});
  const recordedRows=null;
  attachList(route,length,colors,setData,recordedRows);
  const useRecorded=()=>setData(recordedRows,null,false,true);
  $('recorded').onclick=()=>{if(matched)useRecorded()};
  if(review){
    setData(integration.reviewSeries(review,route,length),review.rows.map(r=>r.display||r.name),false);
    reviewFrame=integration.attachReview(review,length,end,stops,colors);controls.mode();
    if(data.length===1&&!review.manual&&Array.isArray(review.personal)){
      import('./personal-view.js?v=1').then(({personalView})=>{
        updateInsights=personalView(review.personal);refresh();
      }).catch(error=>console.warn('Personliga insikter',error));
    }
  }else if(matched&&(params.get('tider')==='chip'||(page&&!params.has('tider'))))useRecorded();else setData();
  if(params.get('folj')==='ledaren')$('follow').value='leader';
  if(params.has('kontroll'))goToControl(stops.find(s=>s.d===1000*Number(params.get('kontroll'))));
  $('play').disabled=false;
  import('./forest-music.js?v=1').then(({forestMusic})=>{
    music=forestMusic($('play'));music(playing);
  }).catch(error=>console.warn('Musik',error));
}
start().catch(e=>{if(new URLSearchParams(location.search).has('analys'))window.frameElement?.dispatchEvent(new Event('ukaFailure'));$('status').textContent='Laddning misslyckades · '+e.message});
