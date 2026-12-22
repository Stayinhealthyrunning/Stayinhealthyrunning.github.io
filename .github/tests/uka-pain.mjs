import assert from 'node:assert/strict';
import {readFileSync as file} from 'node:fs';
import {lists,groups} from '../../uka-pain-splits/event.js';
import {field,edition,replayRows,podium,match,strategy,q,rank,searchKeys} from '../../uka-pain-splits/field.js';
import {reviewSeries} from '../../uka-pain-splits/replay.js';
import {comparison,profile,duelPanel,facts} from '../../uka-pain-splits/panels.js';
import {overview,segmentLab,courseDetail,history} from '../../uka-pain-splits/statistics.js';
import {stretch,highlights,classes,clubPanel,between,exceptional,savedPanel} from '../../uka-pain-splits/insights.js';
import {interpolate} from '../../uka-pain-splits/terrain/duel-times.js';
import {resultsFor} from '../../uka-pain-splits/provider.js';
import {races} from '../../races.js';
import {existsSync} from 'node:fs';
const path=fn=>new URL('../../uka-pain-splits/'+fn,import.meta.url);
const json=fn=>JSON.parse(file(path(fn+'.json')));
const refs=json('tracks'),tracks=json('terrain/spar');
assert.equal(tracks.length,4);
assert(tracks.every(r=>r.race==='uka'));
assert(!existsSync(path('results.json')));
assert(races.some(r=>r.key==='uka-pain'&&r.available&&r.url==='/uka-pain-splits/'));
const html=file(path('index.html'),'utf8');
assert(html.includes('noindex')&&html.includes('no-referrer')&&!html.includes('Privat beta'));
for (const name of ['mark.svg','skog.webp','terrain/detail/crowns-shaded.webp','terrain/detail/uka/canopy.bin','terrain/tracking/uka.bin','terrain/tracking/uka.webp','terrain/relief/uka-ortho.webp','terrain/patch-worker.js']) assert(existsSync(path(name)));
const db={};
const get=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
  assert(options.credentials==='omit'&&options.cache==='no-store'&&options.mode==='cors');
  assert(/^https:\/\/uka-pain-resultat\.nearpivot2\.chatgpt\.site\/v1\/202[1-6]-[1-4]\.json$/.test(url));
  return get(url,{signal:options.signal,headers:{Origin:'https://www.loppanalys.se'}});
};
for(const family of [1,2,3,4]){
  const batch=await resultsFor({family},lists);
  assert(Object.keys(batch).length===6&&Object.keys(batch).every(key=>key.endsWith('-'+family)));
  Object.assign(db,batch);
}
const all=lists.map(l=>edition(l,db[l.year+'-'+l.family],refs[l.family]));
const index=Object.fromEntries(all.map(e=>[e.key,e]));
const safe=s=>assert(!/NaN|undefined|Infinity|\[object Object\]/.test(s),'Invalid values in rendered analysis');
let total=0,finished=0,dns=0,dnf=0,checks=0,complete=0,measured=0;
for(const e of all){
  const fieldAll=field(e);
  assert(e.fin.every(r=>replayRows(e,[r])[0].display===(r.name||'Namn saknas · '+r.code)));
  const a=e.fin.slice(0,2);
  assert(!comparison(e,[],index).includes('data-action="example"'));
  for(const category of ['K','M']){
    const group=podium(e,category);
    const expected=e.rows.filter(r=>r.status==='OK'&&r.sex===category).sort((a,b)=>a.t-b.t||a.rank-b.rank).slice(0,3);
    assert.deepEqual(group.map(r=>r.id),expected.map(r=>r.id));
    if(group.length)assert.equal(replayRows(e,group).length,group.length);
    if(group.length<3)console.log('Coverage',e.key,category,group.length);
  }
  if(e.clubs.length){
    console.log('Club groups',e.key,e.clubs.length);
    assert(e.clubs.every(([label,,count])=>label.trim()&&count>=5));
    assert.equal(clubPanel(e).includes('id="clubQuery"'),e.clubs.length>1);
  }
  else assert.equal(clubPanel(e),'');
  const src=db[e.key];
  assert.deepEqual(Object.keys(src).sort(),['clubs','names','rows','stops']);
  assert(!('sha' in src));
  assert(src.rows.every(row=>row.slice(2).every(t=>t==null||Number.isSafeInteger(t))));
  assert(e.rows.every(r=>!r.name||r.status!=='DNS'&&searchKeys(r,r.name.toUpperCase())&&searchKeys(r,r.name.split(' ').reverse().join(' '))));
  assert.throws(()=>edition(e,{...src,names:src.names.map((n,i)=>i===0?'<img src=x>':n)},e.track));
  assert.equal(e.rows.length,new Set(e.rows.map(r=>r.id)).size);
  assert.equal(fieldAll.start+fieldAll.dns,e.rows.length);
  assert.equal(fieldAll.fin.length+fieldAll.dnf,fieldAll.start);
  total+=e.rows.length;finished+=fieldAll.fin.length;dns+=fieldAll.dns;dnf+=fieldAll.dnf;
  const count=src.rows.flatMap(row=>row.slice(3).filter(Number.isFinite)).length;
  checks+=count;complete+=fieldAll.complete.length;
  if(count)measured++;
  if(e.year===2026)assert.equal(count,[0,625,601,660,267][e.family]);
  if(groups[e.key]){
    const g=groups[e.key];
    assert.deepEqual([fieldAll.start,e.fin.length,fieldAll.dnf,fieldAll.dns],[g.start,g.n,g.dnf,g.dns]);
    assert.deepEqual([.10,.25,.5,.75,.9].map(p=>Math.round(q(e.times,p)/60)),g.q);
  }
  for(const s of ['','K','M']){
    const f=field(e,s);
    for(const mode of ['even','median','near']){
      const plan=strategy(e,Math.round(e.median),15,s,mode,'23:45');
      assert.equal(plan.legs.at(-1).arrival,plan.goal);
      assert.equal(plan.legs.reduce((n,l)=>n+l.moving+l.stop,0),plan.goal);
      assert(!plan.historical||plan.count>=5);
    }
    safe(overview(e,s));safe(history(all.map(o=>o.family===e.family?o:{...o,rows:o.rows.length}),e,s));
    safe(stretch(e,s));safe(stretch(e,s,1,e.x.length-1,'gain',true));
    for(let i=0;i<5;i++){
      safe(highlights(e,s,i));
      const ranked=exceptional(f,i);
      assert(ranked.every(row=>row.r.complete&&Number.isFinite(row.value)));
    }
    const full=between(e,s,0,e.x.length-1);
    assert.equal(full.items.length,f.fin.length);
    assert(full.items.every(p=>p.r.t===p.t&&p.gain===null&&Math.abs(p.index-100)<1e-8));
    for(let i=0;i<e.x.length-1;i++){
      const leg=between(e,s,i,i+1,'speed');
      assert.equal(leg.items.length,f.legs[i].values.length);
      assert(leg.items.every(p=>p.t===p.r.seg[i]));
    }
    for(const l of f.legs)safe(segmentLab(e,s,l.i,false));
  }
  safe(classes(e));safe(clubPanel(e));safe(savedPanel(e.rows.slice(0,6),a));
  assert.throws(()=>between(e,'',1,1));
  assert.equal(e.rows.filter(r=>searchKeys(r,'plats 5')).length,e.fin.filter(r=>r.rank===5).length);
  safe(courseDetail(e));safe(facts(e));safe(comparison(e,a,index));safe(duelPanel(e,a));
  const route=tracks.find(r=>r.id===e.track.id);
  for(const r of e.rows){
    if(!r.t){assert.equal(r.total,null);assert.throws(()=>replayRows(e,[r]));continue}
    const data={route:route.id,hash:route.sha256,rows:replayRows(e,[r])};
    const [row]=reviewSeries(data,route,e.track.length);
    assert.equal(row.at(-1)[1],r.t);
    for(const [d,t] of row)assert.equal(interpolate(row,t,1),d);
    r.seg.forEach((v,i)=>{if(r.pass[i]==null||r.pass[i+1]==null)assert.equal(v,null)});
    if(r.complete)assert.equal(r.seg.reduce((a,b)=>a+b),r.t);
  }
  for(const r of [a[0],...['DNF','DNS'].map(s=>e.rows.find(r=>r.status===s)).filter(Boolean)])safe(profile(e,r,[],a));
  assert.equal(reviewSeries({route:route.id,hash:route.sha256,rows:replayRows(e,e.fin.slice(0,5))},route,e.track.length).length,5);
  assert.throws(()=>replayRows(e,e.fin.slice(0,6)));
  assert.throws(()=>replayRows(e,[a[0],a[0]]));
  const other=all.find(x=>x.family===e.family&&x.year!==e.year).fin[0];
  assert.throws(()=>replayRows(e,[a[0],other]));
  assert.equal(match(a[0],other),null);
  safe(comparison(e,[a[0],other],index));
}
assert.deepEqual([total,finished,dns,dnf],[2875,2095,466,314]);
assert(all.flatMap(e=>e.rows).filter(r=>r.name).length<=2407);
assert.deepEqual([checks,complete,measured],[8173,2039,24]);
const demo=index['2026-2'].fin.filter(r=>[61416,61417].includes(r.t)&&r.sex==='M');
assert.deepEqual(demo.map(r=>r.t),[61416,61417]);
assert(searchKeys(demo[0],'17:03:36'));
const lead=match(...demo).pass.filter(t=>t!==null&&t!==0);
assert.equal(lead.slice(1).filter((t,i)=>Math.sign(t)!==Math.sign(lead[i])).length,5);
assert.equal(rank(100,[110,90,100,100]),2);
assert.equal(strategy(index['2026-3'],60,1,'','median'),null);
assert.deepEqual(demo.map(x=>x.code),['M036','M037']);
assert.equal(match(...demo).gap,-1);
console.log('Verified analyses, timing, GPX, search, replay and personal plans for all 24 editions.');
