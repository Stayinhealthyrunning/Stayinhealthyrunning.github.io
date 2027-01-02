export function reference(e){
 const area=document.body.dataset.area;
 if(window.raceMaps)return window.raceMaps.select(e);
 if(area==='kulla')return window.kullaMap?.find(e);
 if(area==='harno'||area==='hoga')return window.referenceCourses?.find(t=>t.label===e.km+' km'&&e.family===e.km);
 if(area!=='sand')return;
 const label=({31:'30K',60:'60K',96:'90K',185:'180K'})[e.km];
 return window.referenceCourses?.find(t=>t.label===label);
}
export function drawCourse(box,e,colors,n){
 const ref=reference(e);
 if(!ref)return ()=>{};
 const {points:p,segments}=ref;
 if(window.L&&ref.origin){
   const el=document.createElement('div');
   el.style='height:clamp(340px,59vh,660px);width:100%;isolation:isolate;border-radius:14px;margin:12px 0;background:#e4eeea';
   el.setAttribute('aria-label','Karta över '+ref.label);
   box.querySelector('.actions').after(el);
   const L=window.L,map=L.map(el,{scrollWheelZoom:false,zoomSnap:.25,preferCanvas:true});
   const notice=document.createElement('small');el.after(notice);
   const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
   tiles.on('tileerror',()=>notice.textContent='En del av bakgrundskartan kunde inte laddas. Banlinjen visas fortfarande.').addTo(map);
   const [lat,lon,cos]=ref.origin;
   const at=q=>[lat-q[2]/111195,lon+q[1]/(111195*cos)];
   const parts=segments.map((j,i)=>p.slice(j,segments[i+1]??p.length).map(at));
   const outline=L.polyline(parts,{color:'white',weight:8,opacity:.93,interactive:false}).addTo(map);
   L.polyline(parts,{color:'#702659',weight:4.5,opacity:.95,interactive:false}).addTo(map);
   map.fitBounds(outline.getBounds(),{padding:[30,30]});
   L.control.scale({imperial:false}).addTo(map);
   for(const [v,t] of [[p[0],'Start'],[p.at(-1),'Mål']]) L.circleMarker(at(v),{radius:6,weight:3,color:'white',fillColor:t==='Start'?'#075f41':'#242536',fillOpacity:1}).bindTooltip(t).addTo(map);
   const markers=colors.slice(0,n).map((color,j)=>L.marker(at(p[0]),{title:'Löpare '+(j+1),icon:L.divIcon({className:'race-pin',iconSize:[26,26],html:'<span style="display:grid;place-items:center;background:'+color+';color:white;border:2px solid white;box-shadow:0 1px 5px #0007;border-radius:50%;font:bold 14px system-ui;height:26px">'+(j+1)+'</span>'})}).addTo(map));
   const observer=new MutationObserver(()=>{if(!el.isConnected){observer.disconnect();map.remove()}});
   observer.observe(document.body,{childList:true,subtree:true});
   return (i,f)=>{
     const laps=document.body.dataset.area==='black'?e.family/10:1;
     const d=p.at(-1)[0]*(f>=1?1:(f*laps)%1);let a=0,b=p.length-1;
     while(a+1<b){const m=(a+b)>>1;if(p[m][0]<=d)a=m;else b=m}
     const k=segments.includes(b)?Number(d>=p[b][0]):(d-p[a][0])/(p[b][0]-p[a][0]||1);
     const u=at(p[a]),v=at(p[b]);
     markers[i].setLatLng([u[0]+(v[0]-u[0])*k,u[1]+(v[1]-u[1])*k]);
   }
 }
 const X=p.map(q=>q[1]),Y=p.map(q=>q[2]),x=Math.min(...X),y=Math.min(...Y);
 const scale=Math.min(930/(Math.max(...X)-x),560/(Math.max(...Y)-y));
 const centerX=(Math.max(...X)+x)/2,centerY=(Math.max(...Y)+y)/2;
 const at=q=>[500+(q[1]-centerX)*scale,310+(q[2]-centerY)*scale];
 const lines=segments.map((i,k)=>'M'+p.slice(i,segments[k+1]??p.length).map(v=>at(v).map(Math.round).join(',')).join(' L')).join(' ');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 1000 620');
 svg.style='width:100%;display:block;height:auto;stroke:none;fill:#173b33;max-height:58vh;background:#eff4ed;border-radius:16px';
 svg.setAttribute('aria-label','Referensbana '+ref.label+' med uppskattade löparpositioner');
 svg.innerHTML='<path fill="none" stroke="#226450" stroke-linejoin="round" stroke-width="6" d="'+lines+'"/><text x="35" y="58" font-size="32">↑ N</text>';
 box.querySelector('.actions').after(svg);
 const markers=colors.slice(0,n).map((color,i)=>{
 const g=document.createElementNS(svg.namespaceURI,'g');
 g.innerHTML='<circle r="21" stroke="#fff" stroke-width="4" fill="'+color+'"/><text text-anchor="middle" y="9" font-size="26" fill="white" font-weight="bold">'+(i+1)+'</text>';
 svg.append(g);return g});
 return (i,f)=>{
 const d=p.at(-1)[0]*f;let a=0,b=p.length-1;
 while(a+1<b){const m=(a+b)>>1;if(p[m][0]<=d)a=m;else b=m}
 const k=segments.includes(b)?Number(d>=p[b][0]):(d-p[a][0])/(p[b][0]-p[a][0]||1);
 const pt=at(p[a]).map((v,j)=>v+(at(p[b])[j]-v)*k);
 markers[i].setAttribute('transform','translate('+pt.join(' ')+')')
 }
}
