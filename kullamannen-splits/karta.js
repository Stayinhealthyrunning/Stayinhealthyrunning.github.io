(() => {
  const routes=window.referenceCourses||[];
  if(document.getElementById('course')?.tagName==='SELECT'){
    const upcoming=routes.filter(r=>r.year===2026).map(r=>({...r,trackYear:r.year,year:2027,sourceUrl:r.sourceUrl.replace('/races-runners/races/','/races/')}));
    window.referenceCourses=[...upcoming,...routes];
  }
  const nearest=(arr,y)=>arr.sort((a,b)=>Math.abs(a.year-y)-Math.abs(b.year-y))[0];
  const find=e=>e.family===161&&e.year===2019?routes.find(r=>r.year===2019&&r.family===161):e.year>=2024&&e.year<=2026?nearest(routes.filter(r=>r.family===e.family),e.year):undefined;
  const plan=c=>{
    const route=c.reference?c:c.label==="100 miles"&&c.year===2019?find({year:2019,family:161}):nearest(routes.filter(r=>c.label.startsWith(r.label+' · ')),c.year);
    if(!route)return c;
    return {...route,year:c.year,trackYear:route.trackYear??route.year,label:c.label};
  };
  function ask(e){
    const subject=encodeURIComponent('GPX för Kullamannen '+e.year+' · '+e.label);
    return '<p class="askGPX" style="line-height:1.55">'+(find(e)||e.reference?'Stämmer inte banan? ':'Saknar du banan? ')+'<a style="color:inherit;text-decoration:underline" href="mailto:stefan.stebe3@gmail.com?subject='+subject+'">Mejla gärna rätt GPX-fil</a> så kan vi uppdatera kartan. Ange år och distans.</p>';
  }
  function profile(e){
    const r=find(e);
    if(!r)return '';
    const p=r.points,high=Math.max(...p.map(v=>v[3])),low=Math.min(...p.map(v=>v[3]));
    const path=p.map(v=>(v[0]*960/p.at(-1)[0]+20).toFixed(1)+','+(164-145*(v[3]-low)/Math.max(1,high-low)).toFixed(1)).join(' ');
    const km=r.km.toLocaleString('sv-SE',{maximumFractionDigits:2});
    return '<h2>Banan i detalj</h2><p>'+r.label+' · GPX '+r.year+' · '+km+' km'+(e.year!==r.year?' · Referensbana för '+e.year+'. Sträckningen kan skilja sig från tävlingsåret.':'')+'</p>'+
      '<svg viewBox="0 0 1000 185" style="width:100%;display:block;height:auto;stroke:none;background:#eef4ee;border-radius:12px" role="img" aria-label="Höjdprofil från start till mål"><polygon points="20,165 '+path+' 980,165" fill="#b5d3c3"/><polyline points="'+path+'" stroke="#195d49" stroke-width="3" fill="none"/></svg>'+
      '<div class="between"><span>Start</span><span>Mål · '+km+' km</span></div><p>Utjämnad höjdprofil · '+Math.round(low)+'–'+Math.round(high)+' m ö.h. Beräknade höjder kan avvika från arrangörens uppgifter.</p><a href="#map-duel">Visa kartduellen</a>';
  }
  window.kullaMap={find,plan,ask,profile};
})();
