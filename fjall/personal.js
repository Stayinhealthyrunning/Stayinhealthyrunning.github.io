import {pace,q} from './field.js?v=fjall2';

// Use timing distances, never the length of the reference GPX. Do not
// interpolate missing splits or assign a placement to the mass start.
export function personalInsights(e,r,group){
  const legs=[],cards=[];
  if(!r?.t||!e.measured)return cards;

  for(let i=0;i<e.x.length-1;i++){
    const a=r.pass[i],b=r.pass[i+1],km=e.x[i+1]-e.x[i];
    if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||km<=0)continue;
    legs.push({i,a,b,s:(b-a)/km,label:e.stops[i]+' → '+e.stops[i+1],
      pos:group.legs[i].positions.get(r),gain:group.legs[i].positions.get(r)?.gain??0});
  }
  if(legs.length<2)return cards;
  function add(type,title,l,detail,time,label=l.label){
    cards.push({type,title,label,detail,time,start:l.a,end:l.b});
  }
  const sorted=legs.slice().sort((a,b)=>a.s-b.s);
  const fast=sorted[0],slow=sorted.at(-1);
  if(slow.s-fast.s>1e-6){
    add('fast','Snabbaste delsträckan',fast,pace(fast.s,1),(fast.a+fast.b)/2);
    add('slow','Tuffaste delsträckan',slow,'Lägst fart · '+pace(slow.s,1),(slow.a+slow.b)/2);
  }
  const gains=legs.slice().sort((a,b)=>b.gain-a.gain);
  for(const l of [gains.find(x=>x.gain>0),gains.findLast(x=>x.gain<0)]){
    if(!l)continue;
    const change=(l.gain>0?'+':'−')+Math.abs(l.gain);
    add(l.gain>0?'gain':'loss',l.gain>0?'Största placeringslyftet':'Största placeringstappet',
      l,'Plats '+l.pos.start+' → '+l.pos.end+' ('+change+') bland '+group.legs[l.i].participants.length+' med båda tiderna',l.b);
  }
  if(legs.length>=3){
    const last=legs.at(-1),median=q(legs.map(l=>l.s));
    if(last.b===r.t&&last.s<median-1e-6)
      add('finish','Stark avslutning',last,pace(last.s,1)+' · egen median '+pace(median,1),last.b);
    const pairs=legs.slice(1).flatMap((b,i)=>{
      const a=legs[i];
      return b.i===a.i+1?[{a,b,d:b.s-a.s}]:[];
    }).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d));
    if(pairs.length){
      const {a,b,d}=pairs[0],shift=pairs.at(-1);
      add('even','Jämnast tempo',{...b,a:a.a},Math.round(Math.abs(d))+' sek/km i skillnad',b.b,
        e.stops[a.i]+' → '+e.stops[b.i+1]);
      if(Math.abs(shift.d)>=15)add('shift','Största fartförändringen',shift.b,
        Math.round(Math.abs(shift.d))+' sek/km '+(shift.d>0?'långsammare':'snabbare'),
        shift.b.a,'Efter '+e.stops[shift.b.i]);
    }
  }
  if(!cards.length&&slow.s-fast.s<=1e-6)add('even','Jämnt tempo',fast,pace(fast.s,1)+' på alla uppmätta delar',fast.b);
  return cards;
}
