import './local.js?v=idre26';
import {lists} from './event.js?v=idre22b';

// Results stay off until an explicit reviewed release includes 2026.
const release=document.body.dataset.reviewed;
if(release==='2026'&&lists.some(m=>m.year===2026&&m.rows>0)){
  const years=lists.map(m=>m.year);
  document.getElementById('review').textContent='Idre Fjäll · Resultat '+Math.min(...years)+'–'+Math.max(...years);
  for(const name of ['nav','controls','results']){
    document.getElementById('fallback-'+name).replaceWith(document.getElementById('ready-'+name).content.cloneNode(true));
  }
  import('./race.js?v=idre22b').catch(()=>{
    document.getElementById('sections').textContent='Resultatdelen kunde inte öppnas. Bananalysen finns nedan.';
    if(!document.getElementById('map-duel')){
      const box=document.createElement('section');box.id='map-duel';document.querySelector('main').append(box);
    }
  });
}
