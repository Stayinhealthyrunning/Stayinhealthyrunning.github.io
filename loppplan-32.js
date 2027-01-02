
const data=[{...source,id:raceId,courses:source.years.flatMap(y=>y.courses.filter(c=>c.km).map(c=>({...c,year:y.year})))}],
$=id=>document.getElementById(id),fmt=(x,n=1)=>x.toLocaleString('sv-SE',{maximumFractionDigits:n}),pad=n=>String(n).padStart(2,'0'),h=m=>pad(Math.floor(m/60))+':'+pad(m%60),time=s=>h(Math.floor(s/60))+':'+pad(s%60),parse=s=>/^\d{1,3}:[0-5]\d$/.test(s)?Number(s.split(':')[0])*3600+Number(s.slice(-2))*60:0
const refs=Array.isArray(window.referenceCourses)?window.referenceCourses:[];
const themes=[['#153f3c','#d2f686','VÄSTKUSTEN'],['#173e64','#9ae7ff','STOCKHOLM'],['#443559','#ffd9ab','HÄRNÖN'],['#272b38','#ffc784','VARVLOPP'],['#582937','#ffd59d','KULLABERG'],['#153e51','#99f1d4','HÖGA KUSTEN']]
let eventData,c,p,plans,t=0,playing=false,stamp,lines,frame,geoMap,geoMarkers=[],mapPromise
const opts=(el,arr)=>$(el).innerHTML=arr.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')
opts('race',data.map(x=>x.name));$('race').hidden=data.length===1
function race(){
 eventData=data[+$('race').value];let [ink,light,tag]=themes[eventData.id]
 document.body.style.setProperty('--ink',ink);document.body.style.setProperty('--light',light)
 $('tag').textContent=tag+'  /  BANPLANERAREN';$('name').textContent=eventData.name
 const historical=eventData.courses.length
 eventData.courses=eventData.courses.filter(x=>!x.reference).concat(refs)
 const select=$('course');select.replaceChildren()
 function group(label,items,offset){if(!items.length)return;let g=document.createElement('optgroup');g.label=label;items.forEach((v,i)=>{let o=document.createElement('option');o.value=String(offset+i);o.textContent=(v.reference?'Referens · ':'')+v.year+' · '+v.label;g.append(o)});select.append(g)}
 group('Referensbanor – egna tider',refs,historical)
 group('Historiska distanser – egna tider',eventData.courses.slice(0,historical),0)
 select.value=String(refs.length?historical:0);course()
}
function course(){
 if(geoMap){geoMap.remove();geoMap=null;geoMarkers=[]} c=eventData.courses[+$('course').value];if(!c)return;
 if(window.raceMaps)c=window.raceMaps.plan(c);
 if(window.kullaMap)c=window.kullaMap.plan(c);
 p=c.points;$('km').value=$('elapsed').value=''
 $('a').value=h(Math.round(c.km*8));$('b').value=h(Math.round(c.km*9));$('stop').value=0
 $('laps').hidden=eventData.id!==3;$('interval').hidden=!$('laps').hidden;$('count').value=eventData.id===3?({'10 miles':1,'20 miles':2,'Instegsultra 48 km':3,'50 miles':5,'100 miles':10}[c.label]??1):1
 $('note').innerHTML='Planering med egna tider · '+(c.officialTotal?'Underlaget omfattar '+c.rows+' av '+c.officialTotal+' poster i listan. ':c.rows===null?'Endast antal per år finns. ':'Underlaget innehåller '+c.rows+' poster för detta val. ')+'<a href="#archive">Se alla år och begränsningar ↓</a>'
 if(c.reference){
  $('note').textContent=c.flatData?'Preliminär bana 2027 · '+c.label+' · Kartlinjen mäter '+fmt(c.km,2)+' km. Tidsplanen följer kartans längd. Höjddata saknas.':window.raceMaps?'Banreferens · '+(c.refLabel||c.label)+' · '+c.trackYear+' · '+fmt(c.km,2)+' km. Sträckningen kan skilja sig från tävlingsåret. '+(c.notes||''):window.kullaMap?'Kullamannen · GPX '+c.trackYear+' · '+fmt(c.km,2)+' km längs spåret. '+(c.year!==c.trackYear?'Referensbanan kan skilja sig från tävlingsåret.':''):'Banreferens · '+c.year+' · Härlett från arrangörens original-GPX, godkänt för publicering. Inte knuten till historiska resultat. '+(c.notes||'')
 }else{
  $('note').append(' · Ingen banlinje är verifierad för detta historiska val.')
 }
 let url=officialLinks.courses[c.year+'|'+c.label]||officialLinks.years[c.year]||officialLinks.archive, direct=Boolean(officialLinks.courses[c.year+'|'+c.label]||officialLinks.years[c.year])
 let official=$('selected-source');official.replaceChildren()
 let a=document.createElement('a');a.href=c.reference?officialLinks.archive:url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=c.reference?'Öppna arrangörens historiska resultatarkiv':direct?'Öppna officiella resultat · '+c.year+' · '+c.label:'Sök '+c.year+' · '+c.label+' hos arrangören'
 official.append(a)
 $('route').hidden=!p;$('route').parentNode.style.gridTemplateColumns=p?'':'1fr'
 $('mode').textContent=p?'Höjdprofil och tidsduell':'Tidsduell på distansskala'
 let svg=(box,body)=>'<svg viewBox="'+box+'">'+body+'</svg>'
 const dots=id=>['A','B'].map((x,i)=>'<g id="'+id+x+'"><circle r="10" fill="'+(i?'#ffac80':'var(--light)')+'" stroke="#13242d" stroke-width="2"/><text fill="#122427" text-anchor="middle" y="4" font-size="11" font-weight="800">'+x+'</text></g>').join('')
 let path='M14 50H386'
 if(p){
  let mx=Math.max(...p.map(v=>Math.abs(v[1]))),my=Math.max(...p.map(v=>Math.abs(v[2]))),s=Math.min(168/mx,122/my),hi=Math.max(...p.map(v=>v[3])),lo=Math.min(...p.map(v=>v[3]))
  for(let v of p){v[5]=190+s*v[1];v[6]=158+s*v[2];v[7]=85-66*(v[3]-lo)/Math.max(1,hi-lo)}
  let line=p.map((v,i)=>(c.segments.includes(i)?'M':'L')+v[5].toFixed(2)+' '+v[6].toFixed(2)).join('')
  $('route').innerHTML='<small class="refLabel">Banreferens · nord uppåt</small><div id="routeSketch">'+svg('0 0 380 310','<path stroke="var(--light)" fill="none" stroke-width="2" d="'+line+'"/>'+dots('map'))+'</div><div id="geoMap" hidden aria-label="Interaktiv referenskarta"></div><button id="backgroundMap" type="button">Visa på geografisk karta</button><p class="mapDetails" id="mapStatus" role="status">Banlinjen och höjdprofilen fungerar även utan extern karttjänst.</p>'
  if(window.kullaMap)$('route').insertAdjacentHTML('beforeend',window.kullaMap.ask(c))
  if(window.raceMaps)$('route').insertAdjacentHTML('beforeend',window.raceMaps.info(c))
  $('backgroundMap').onclick=()=>openMap(c)
  openMap(c)
  let a=document.createElement('a');a.href=c.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';a.textContent=c.archiveTrace?'Visa spåret på Trace de Trail':'Arrangörens baninformation';$('route').append(a)
  $('mode').textContent='Höjdprofil och kartduell · egna tider'
  path=p.map((v,i)=>(i?'L':'M')+(14+372*v[0]/1000/c.km).toFixed(1)+' '+v[7].toFixed(1)).join('')
 }
 if(c.flatData){path='M14 50H386';$('mode').textContent='Distans och kartduell · egna tider';$('mapStatus').textContent='Laddar karta…'}
 if(!p&&window.raceMaps){
   $('route').innerHTML=window.raceMaps.info(c);
   $('route').hidden=false;
 }
 $('profile').innerHTML=svg('0 0 400 105','<path fill="var(--light)" opacity=".15" d="'+path+'V96H14Z"/><path fill="none" stroke="var(--light)" stroke-width="1.5" d="'+path+'"/>'+dots('pr'))
 if(p&&!c.flatData){let m=document.createElement('small');m.textContent='0–'+fmt(c.km,2)+' km · '+Math.round(Math.min(...p.map(v=>v[3])))+'–'+Math.round(Math.max(...p.map(v=>v[3])))+' m ö.h. (utjämnad profil)';m.style.cssText='display:block;color:#e2e8e4;padding:0 10px 8px';$('profile').append(m)}
 update()
}
function coordinates(v,course=c){return [course.origin[0]-v[2]/111195,course.origin[1]+v[1]/(111195*course.origin[2])]}
function leafReady(){
 if(window.L)return Promise.resolve(window.L)
 if(!mapPromise)mapPromise=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='/ultravasan-analys/vendor/leaflet-1.9.4/leaflet.css';css.crossOrigin='anonymous';document.head.append(css)
  const js=document.createElement('script');js.src='/ultravasan-analys/vendor/leaflet-1.9.4/leaflet.js';js.crossOrigin='anonymous';js.onload=()=>window.L?resolve(window.L):reject(new Error('Leaflet'));js.onerror=()=>reject(new Error('Leaflet'));document.head.append(js)
 }).catch(e=>{mapPromise=null;throw e})
 return mapPromise
}
async function openMap(course){
 const button=$('backgroundMap');button.disabled=true;$('mapStatus').textContent='Laddar den geografiska bakgrundskartan…'
 try{
  const L=await leafReady();if(c!==course||!button.isConnected)return
  $('geoMap').hidden=false
  geoMap=L.map('geoMap',{scrollWheelZoom:false,attributionControl:true})
  const base=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'})
  base.on('tileerror',()=>{if(c===course&&$('mapStatus'))$('mapStatus').textContent='Bakgrundskartan är inte tillgänglig. Den godkända banlinjen visas fortfarande.'})
  base.addTo(geoMap)
  const segments=course.segments.map((v,i)=>course.points.slice(v,course.segments[i+1]??course.points.length).map(x=>coordinates(x,course)))
  let line=L.polyline(segments,{color:'#146b4e',weight:5,opacity:.91}).addTo(geoMap)
  geoMap.fitBounds(line.getBounds(),{padding:[24,24]})
  L.control.scale({imperial:false}).addTo(geoMap)
  for(const [i,t] of ['Start','Mål'].entries()){let q=i?course.points.at(-1):course.points[0];L.circleMarker(coordinates(q,course),{radius:6,color:'#21362f',fillColor:'#fff',fillOpacity:1,weight:2}).bindTooltip(t).addTo(geoMap)}
  geoMarkers=['A','B'].map((label,i)=>L.circleMarker(coordinates(course.points[0],course),{radius:7,color:i?'#ab4714':'#254a1c',fillColor:i?'#ffac80':'#d2f686',fillOpacity:1,weight:2}).bindTooltip(label,{permanent:true,direction:i?'right':'left'}).addTo(geoMap))
  $('routeSketch').hidden=true;button.textContent='Visa banlinje utan bakgrund';button.disabled=false
  $('mapStatus').textContent='Zooma och panorera kartan. Kartduellen visar två egna tidsplaner, inte registrerade löparpositioner.'
  button.onclick=()=>{geoMap.remove();geoMap=null;geoMarkers=[];$('geoMap').hidden=true;$('routeSketch').hidden=false;button.textContent='Visa på geografisk karta';button.onclick=()=>openMap(course);$('mapStatus').textContent='Banlinje utan extern bakgrundskarta.'}
  if(plans)draw()
 }catch(e){if(c!==course||!button.isConnected)return;if(geoMap){geoMap.remove();geoMap=null}geoMarkers=[];$('geoMap').hidden=true;$('routeSketch').hidden=false;button.disabled=false;$('mapStatus').textContent='Kartan kunde inte laddas. Banlinjen är fortfarande tillgänglig.'}
}
function point(x,k){
 if(!p)return 0
 let l=0,r=p.length-1,d=x*1000
 while(r-l>1){let m=(l+r)>>1;if(p[m][0]<=d)l=m;else r=m}
 return p[l][k]+(p[r][k]-p[l][k])*(d-p[l][0])/(p[r][0]-p[l][0]||1)
}
function pause(){playing=false;cancelAnimationFrame(frame);$('play').textContent='Starta'}
function update(){
 pause();t=0
 let A=parse($('a').value),B=parse($('b').value),start=parse($('start').value),stop=+$('stop').value*60,n=eventData.id===3?+$('count').value:Math.ceil(c.km/+$('step').value)
 let bad=!A||!B||!$('start').value||!$('stop').value||stop<0||stop%60!==0||!Number.isInteger(n)||n<1||n>100||Math.min(A,B)-stop*(n-1)<c.km*60
 $('error').textContent=bad?'Kontrollera tider (tim:min), 1–100 etapper och hela pausminuter. Avsätt minst en minut per kilometer för rörelse.':''
 $('result').hidden=bad;$('insight').hidden=bad;$('facts').hidden=bad;if(bad){plans=null;lines=null;$('personal').textContent='';return}
 let end=x=>time((x+start)%86400)+(x+start>=86400?' +'+Math.floor((x+start)/86400):'')
 let gain=point(c.km,4)
 plans=[A,B].map(total=>Array.from({length:n+1},(_,i)=>{
 let x=i===n?c.km:eventData.id===3?c.km*i/n:i*+$('step').value,g=point(x,4),arrival=Math.round((total-(n-1)*stop)*(x+g/100)/(c.km+gain/100))+Math.max(0,i-1)*stop
 return {x,g,arrival,leave:arrival+(i&&i<n?stop:0)}
 }))
 let a=plans[0],items=[[p?'Spårlängd':'Distans',fmt(c.km,2)+' km'],[p&&!c.flatData?'Stigning ≈':'Etapper',p&&!c.flatData?Math.round(gain)+' m':n],['Tempo A / km',time(Math.round(A/c.km)).replace(/^00:/,'')],['Paus totalt',(n-1)*stop/60+' min'],['Målgång A',end(A)]]
 $('facts').innerHTML=items.map(([l,v])=>'<div>'+l+'<b>'+v+'</b></div>').join('')
 let rows=a.slice(1).map((v,i)=>[fmt(v.x,3),...(p&&!c.flatData?[Math.round(v.g-a[i].g)]:[]),time(v.arrival-a[i].leave),time(v.arrival),end(v.arrival),time(plans[1][i+1].arrival)])
 lines=[['km',...(p&&!c.flatData?['Upp ≈ m']:[]),'Rörelse A','Totalt A','Klockan A','Totalt B'],...rows]
 $('head').innerHTML='<tr>'+lines[0].map(x=>'<th>'+x+'</th>').join('')+'</tr>'
 $('rows').innerHTML=rows.map((r,i)=>'<tr><td><button data-i="'+(i+1)+'">'+r[0]+'</button></td>'+r.slice(1).map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')
 let j=1;for(let i=2;i<=n;i++)if(a[i].g-a[i-1].g>a[j].g-a[j-1].g)j=i
 $('insight').textContent=(p&&!c.flatData?'Mest stigning mellan '+fmt(a[j-1].x)+' och '+fmt(a[j].x)+' km, cirka '+Math.round(a[j].g-a[j-1].g)+' m. ':eventData.id===3?'Varje varv blir '+fmt(c.km/n,3)+' km. ':'')+'Plan A kräver '+time(Math.round((A-(n-1)*stop)/c.km)).replace(/^00:/,'')+' per km i rörelse. '+(A===B?'Planerna är lika långa.':'A når mål '+time(Math.abs(A-B))+(A<B?' före':' efter')+' B.')
 $('bar').max=Math.max(A,B);draw();insights()
}
function insights(){
 let raw=$('km').value.trim().replace(',','.'),x=Number(raw),v=$('elapsed').value.trim(),out=$('personal')
 out.textContent=''
 if(!plans||!v&&!raw)return
 if(!/^\d+(\.\d+)?$/.test(raw)||x<=0||x>c.km+0.005||!/^\d{1,3}:[0-5]\d(:[0-5]\d)?$/.test(v)){out.textContent='Ange en sträcka längs banan och en giltig tid.';return}
 // Match the three decimals shown in the passage table before counting stops.
 let checkpoint=plans[0].find(q=>q.x>0&&Number(q.x.toFixed(3))===x)
 if(checkpoint)x=checkpoint.x
 else if(Math.abs(x-c.km)<=0.005)x=c.km
 let parts=v.split(':').map(Number),s=parts[0]*3600+parts[1]*60+(parts[2]||0)
 if(!s){out.textContent='Tiden måste vara större än noll.';return}
 function comparison(plan,label){
  let j=plan.findIndex(q=>q.x>=x),u=plan[j-1],w=plan[j]
  let delta=s-Math.round(u.leave+(w.arrival-u.leave)*(x-u.x)/(w.x-u.x))
  return (delta===0?'Du följer ':time(Math.abs(delta))+(delta>0?' efter ':' före '))+'plan '+label+'.'
 }
 let a=plans[0]
 let remaining=a.at(-1).arrival-s,rest=a.filter(q=>q.x>=x).reduce((sum,q)=>sum+q.leave-q.arrival,0)
 out.textContent=comparison(a,'A')+' '+comparison(plans[1],'B')+' Ditt snitt inklusive pauser är '+time(Math.round(s/x)).replace(/^00:/,'')+' per km. '+(x===c.km?'Du är i mål.':remaining<=rest?'Måltiden i plan A kan inte nås med återstående pauser.':'För att nå målet enligt plan A behöver du hålla '+time(Math.round((remaining-rest)/(c.km-x))).replace(/^00:/,'')+' per km i rörelse under återstående '+fmt(c.km-x,2)+' km med '+rest/60+' min planerad paus.')
}
$('km').oninput=$('elapsed').oninput=insights
$('reset').onclick=()=>{$('km').value=$('elapsed').value='';insights()}
function pos(a,s){
 for(let i=1;i<a.length;i++){let v=a[i],u=a[i-1];if(s<=v.arrival)return u.x+(v.x-u.x)*Math.max(0,s-u.leave)/(v.arrival-u.leave)}
 return c.km
}
function draw(){
 let xs=plans.map(a=>pos(a,t));$('bar').value=Math.floor(t);$('clock').textContent=time(Math.floor(t))
 $('readout').textContent=xs.map((x,i)=>'AB'[i]+' · '+fmt(x,2)+' km'+(x>=c.km?' i mål':plans[i].some(v=>t>=v.arrival&&t<v.leave)?' paus':'')).join('   /   ')
 $('gap').textContent='Avstånd längs banan · '+fmt(Math.round(Math.abs(xs[0]-xs[1])*1000))+' m'+(p&&!c.flatData?'   /   A på cirka '+Math.round(point(xs[0],3))+' m ö.h.':'')
 for(let id of p?['map','pr']:['pr']){
 let pts=xs.map(x=>id==='map'?[point(x,5),point(x,6)]:[14+372*x/c.km,p&&!c.flatData?point(x,7):50])
 let close=Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1])<21
 pts.forEach(([x,y],i)=>$(id+'AB'[i]).setAttribute('transform','translate('+x+' '+Math.max(11,Math.min(id==='map'?299:94,y+(close?i*22-11:0)))+')'))
 }
 if(geoMap&&geoMarkers.length){xs.forEach((x,i)=>geoMarkers[i].setLatLng(coordinates([0,point(x,1),point(x,2)])))}
}
function tick(now){if(!playing)return;t=Math.min(+$('bar').max,t+Math.min(250,now-stamp)*$('speed').value/1000);stamp=now;draw();if(t>=+$('bar').max)pause();else frame=requestAnimationFrame(tick)}
$('play').onclick=()=>{if(!plans)return;if(playing)return pause();if(t>=+$('bar').max)t=0;stamp=performance.now();playing=true;$('play').textContent='Pausa';frame=requestAnimationFrame(tick)}
$('bar').oninput=()=>{if(!plans)return;t=+$('bar').value;draw()}
$('rows').onclick=e=>{if(!plans)return;let i=e.target.dataset.i;if(i){pause();t=plans[0][i].arrival;draw();$('mode').scrollIntoView({block:'center'})}}
$('csv').onclick=()=>{if(!lines)return;let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=eventData.slug+'-'+c.year+'-'+c.label+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('race').onchange=race;$('course').onchange=course;for(let id of ['a','b','start','stop','step','count'])$(id).oninput=update;race()

document.querySelectorAll('button[data-course]').forEach(btn=>btn.onclick=()=>{$('course').value=btn.dataset.course;course();$('hero').scrollIntoView();$('course').focus({preventScroll:true})})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
