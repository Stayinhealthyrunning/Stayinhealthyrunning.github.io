import {fmt,tm,pace,rank,pct,q} from './field.js?v=fjall1';
export const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const row=(cells)=>'<tr>'+cells.map(c=>`<td>${c??'–'}</td>`).join('')+'</tr>';
export const table=(headers,rows,cls='')=>`<div class="tableWrap" tabindex="0" role="region" aria-label="${esc(headers.join(' · '))}"><table class="${cls}"><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
export const hint=t=>`<p class="hint">${t}</p>`;
export const sub=(title,body,cls='')=>`<article class="chartBox ${cls}"><h3>${title}</h3>${body}</article>`;
export const badge=(i)=>`<i class="swatch i${i}">${i+1}</i>`;
export const range=(id,min,max,value,aria)=>`<input type="range" id="${id}" aria-label="${aria}" min="${min}" max="${max}" value="${value}">`;
export function plot(series,xticks,lab,desc,{zero=false,h=193}={}) {
  const values=series.flatMap(s=>s.values.filter(Number.isFinite));
  if(!values.length)return '';
  let min=Math.min(...values,zero?0:Infinity),max=Math.max(...values,zero?0:-Infinity);
  const flat=min===max;
  const x=(i,n)=>135+446*(xticks.fractions?.[i]??i/Math.max(1,n-1));
  const y=t=>flat?(h-12)/2:h-32-(h-52)*(t-min)/(max-min);
  const grid=[...new Map([min,(max+min)/2,max].map(t=>[lab(t),t])).values()].map(t=>`<path stroke="#d4e4dd" d="M132 ${y(t)}H583"/><text x="122" y="${y(t)+5}" text-anchor="end">${esc(lab(t))}</text>`).join('');
  const axis=xticks.map((s,i)=>s!=null?`<text x="${x(i,xticks.length)}" y="${h-6}" text-anchor="${i===0?'start':i===xticks.length-1?'end':'middle'}">${esc(s)}</text>`:'').join('');
  const curves=series.map(({values,color='#007552'})=>{
    const d=values.map((t,i)=>!Number.isFinite(t)?'':(Number.isFinite(values[i-1])?'L':'M')+x(i,values.length)+' '+y(t)).join(' ');
    const dots=values.length<18?values.map((v,i)=>Number.isFinite(v)?`<circle cx="${x(i,values.length)}" cy="${y(v)}" r="4.5" stroke="white" fill="${color}"><title>${esc(lab(v))}</title></circle>`:'').join(''):'';
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="3.5"/>${dots}`;
  }).join('');
  return `<div class="plotArea" tabindex="0" role="region" aria-label="${esc(desc)}"><svg class="plot" role="img" aria-label="${esc(desc)}" viewBox="0 0 606 ${h}">${grid}${axis}${curves}</svg></div>`;
}
export function bar(label,n,max,right,cls='') {
  return `<div class="barRow ${cls}"><span>${label}</span><div><i style="width:${100*n/Math.max(1,max)}%"></i></div><b>${right}</b></div>`;
}
export function distribution(times) {
  if(!times.length)return '';
  const lo=times[0],hi=times.at(-1),step=([300,600,900,1800,3600,7200,10800].find(x=>(hi-lo)/x<13)||14400);
  const a=Math.floor(lo/step)*step,b=Math.floor(hi/step)*step;
  const bins=Array.from({length:1+(b-a)/step},(_,i)=>times.filter(t=>t>=a+i*step&&t<a+(i+1)*step).length);
  return `<div class="hist">${bins.map((n,i)=>`<button data-bin="${a+i*step}" data-size="${step}" title="${tm(a+i*step)} till före ${tm(a+(i+1)*step)} · ${n} i mål" aria-label="${n} målgångar från ${tm(a+i*step)} till före ${tm(a+(i+1)*step)}"><b>${n}</b><i style="height:${n/Math.max(...bins)*100}%"></i></button>`).join('')}</div>
  <div class="between"><span>${tm(a)}</span><span>${step/60} min per stapel</span><span>${tm(b+step)}</span></div>`;
}
export function ticks(e){
  const fractions=e.x.map(d=>d/e.km);
  let prev=0;
  const labels=fractions.map((f,i)=>{
    if(!i)return 'Start';
    if(i===fractions.length-1)return 'Mål';
    if(f-prev<(prev===0 ? .18:.14)||1-f<.17)return null;
    prev=f;return fmt(e.x[i]);
  });
  return Object.assign(labels,{fractions});
}
export const splitsPlot=(e,runners,point='pass',label=tm,zero=false)=>plot(runners.map((r,i)=>({values:r[point],color:['#ba4329','#186a9e','#008367','#c15a13','#6251bc'][i]})),ticks(e),label,'Tid vid kontrollerna i ordning. Värden finns i tabellen.',{zero});
export function routePlot(track,poster=false,section=null){
  if(!track)return '';
  const p=track.points;
  const outline=p.map(x=>x.join(',')).join(' ');
  const {width:w,height:h}=track;
  const pad=Math.max(w,h)*.07;
  let highlight='';
  if(section){
    const part=p.slice(...section.map((d,i)=>Math.round(d*(p.length-1))+i));
    highlight=`<polyline points="${part.map(t=>t.join(',')).join(' ')}" fill="none" stroke="#f55c36" stroke-width="${pad*.135}" stroke-linecap="round"/>`+
      [part[0],part.at(-1)].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${pad*.24}" stroke="#fff" stroke-width="${pad*.066}" fill="${i?'#dd572a':'#09543d'}"/>`).join('');
  }
  const [a,b]=p[0],[x,y,iw,ih]=track.ortho;
  return `<svg class="routeView" viewBox="${-pad} ${-pad} ${w+pad*2} ${h+pad*2}" role="img" aria-label="Översikt av referensspåret med norr uppåt"><image href="/fjall/terrain/relief/${track.race}-ortho.webp" preserveAspectRatio="none" x="${x}" y="${y}" width="${iw}" height="${ih}"/><polyline points="${outline}" stroke="#0f372c" stroke-width="${pad*.135}"/><polyline points="${outline}" stroke="#ffbf5d" stroke-width="${pad*.058}"/>${section?highlight:`<circle cx="${a}" cy="${b}" r="${pad*.19}" stroke="white" stroke-width="${pad*.07}" fill="#09543d"/><circle id="${poster?'startPin':'coursePin'}" cx="${a}" cy="${b}" r="${pad*.16}" fill="#dd572a" stroke="white" stroke-width="${pad*.06}"/>`}</svg>`;
}
export function height(track){
  const {step,dm}=track.profile,top=Math.max(...dm),low=Math.min(...dm);
  const pts=dm.map((v,i)=>[900*Math.min(1,i*step/track.length),164-152*(v-low)/(top-low)]).map(p=>p.join(','));
  return `<div class="between"><b>${Math.round(top/10)} m</b><span>Höjd över havet</span></div><div class="relief"><svg viewBox="0 0 900 174" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,174 ${pts.join(' ')} 900,174" fill="#b9ddc9" stroke="none"/><polyline points="${pts.join(' ')}" fill="none" stroke="#12664e" stroke-width="3"/></svg><i id="elevationPin"></i>${range('elevation',0,1100,0,'Utforska referensspåret')}</div><div class="between"><span>Start</span><span>${fmt(track.length/1000,2)} km</span></div>`;
}
