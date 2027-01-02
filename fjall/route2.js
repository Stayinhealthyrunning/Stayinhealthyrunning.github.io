export function reference(e){
 const area=document.body.dataset.area;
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
