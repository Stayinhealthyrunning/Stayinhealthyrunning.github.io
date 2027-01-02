(()=>{
 const routes=window.referenceCourses||[];
 const area=document.querySelector('[data-race-map]')?.dataset.raceMap||['sand','eco','harno','black','kulla','hoga'][raceId];
 const select=e=>{
   const km=e.km;
   if(area==='idre')return km===84&&e.year===2021?routes.find(r=>r.family===84):undefined;
   if(area==='eco')return km===80?routes.find(r=>r.family===80):undefined;
   if(area==='sand'){
     if(e.year===2023&&km===30&&(e.family===3002||e.label.includes('dag')))return routes.find(r=>r.year===2023);
     const exact=routes.find(r=>r.archiveTrace&&r.family===km&&r.year===(e.year===2024?2025:e.year));
     if(exact)return exact;
   }
   const label=area==='sand'?({30:'30K',31:'30K',60:'60K',90:'90K',96:'90K',185:'180K'})[km]:
      area==='hoga'?({17:'Three Peaks 18 km',18:'Three Peaks 18 km',32:'32 km',43:'45 km',45:'45 km'})[km]:
      area==='harno'&&[20.8,21,22.2].includes(km)?'21 km':null;
   return routes.find(r=>r.label===label);
 };
 function plan(c){
   if(c.reference)return {...c,trackYear:c.year};
   const r=select(c);
   if(!r)return c;
   return {...r,trackYear:r.year,year:c.year,label:c.label,refLabel:r.label};
 }
 function info(e){
   const subject=encodeURIComponent('GPX · '+document.title.split(' · ')[0]+' · '+e.year+' · '+e.label);
   const mail='<p class="askGPX" style="line-height:1.55">Har du en bättre banfil? <a style="color:inherit;text-decoration:underline" href="mailto:stefan.stebe3@gmail.com?subject='+subject+'">Mejla gärna rätt GPX-fil</a> och ange år och distans.</p>';
   const r=e.reference?e:select(e);
   if(r?.archiveTrace)return '<p>Historisk referens från <a style="color:inherit;text-decoration:underline" href="'+r.sourceUrl+'" target="_blank" rel="noopener">Trace de Trail</a>. '+(r.notes||'')+'</p>'+mail;
   if(r)return mail;
   let url,title;
   if(area==='black'){
     url='https://blackriverrun.se/wp-content/uploads/2024/08/Banan.jpeg';
     title='Black River Run · ett varv på 10 miles';
   }
   if(area==='hoga'&&e.km===28){
     url='https://hogakustentrail.se/wp-content/uploads/sites/72/2026/'+(e.km===18?'08/karta-hoga-kusten-3-peaks-tre-toppar-scaled.jpg':'02/hoga-kusten-trail-coast-to-summits-karta.jpg');
     title=e.km===18?'Three Peaks · 18 km':'Coast to Summits · 28 km';
   }
   if(url)return '<figure style="margin:12px auto;text-align:center"><a style="color:inherit" href="'+url+'" target="_blank" rel="noopener"><img src="'+url+'" style="display:block;width:100%;height:auto;max-height:62vh;object-fit:contain;margin:0 auto 8px" alt="'+title+'">Öppna arrangörens karta · '+title+' ↗</a><figcaption>Referenskarta. Banans sträckning kan ha ändrats. Uppspelningen följer distansskalan.</figcaption></figure>'+mail;
   if(area==='eco')return '<p>Banorna har ändrats. <a style="color:inherit;text-decoration:underline" href="/ecotrail-stockholm-splits/#hero">Visa 2027 års fem kartor i banplaneraren</a>.</p>'+mail;
   return mail;
 }
 window.raceMaps={select,plan,info};
})();
