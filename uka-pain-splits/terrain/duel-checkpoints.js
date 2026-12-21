import {clock,interpolate} from './duel-times.js';

// UKA checkpoints are supplied by the selected edition.
const courses={};
export const courseFor=route=>courses[route.id]?.hash===route.sha256?courses[route.id]:undefined;
const km=d=>String(Number((d/1000).toFixed(3)));
const distance=d=>km(d).replace('.',',')+' km';
export function checkpoints(route,track,rows,simulated){
  const course=courseFor(route);
  const stations=new Map();
  const recorded=rows.map(row=>new Set(simulated?[]:row.map(([d])=>d)));
  function add(d,field,value){
    if(!(d>0&&d<track.length))return;
    if(!stations.has(d))stations.set(d,{d,point:track.position(d)});
    stations.get(d)[field]=value;
  }
  for(const d of course?.splits??[])add(d*1000,'split',true);
  for(const [d,name] of course?.water??[])add(d*1000,'water',name);
  // Never present the simulation's internal 150 m samples as checkpoints.
  if(!simulated)for(const row of rows)for(const [d] of row)add(d,'split',true);
  return [...stations.values()].sort((a,b)=>a.d-b.d).map(s=>{
    const kind=s.water?s.split?'Vätska + mellantid':'Vätska':'Mellantid';
    const title=kind+(s.water?' · '+s.water:'')+' · '+distance(s.d);
    const times=rows.map(row=>interpolate(row,s.d,0));
    const measured=recorded.map(points=>points.has(s.d));
    return {...s,kind,title,times,measured};
  });
}
export function approachTime(station,rows,follow){
  const at=rows.map(row=>interpolate(row,Math.max(0,station.d-120),0));
  return follow==='group'||follow==='leader'?Math.min(...at):at[+follow];
}
export function checkpointStatus(stops,racers,follow,elapsed,rate,labels){
  const group=follow==='group';
  const tracked=group||follow==='leader'?racers[0]:racers.find(r=>r.i===+follow);
  let latest=-Infinity,passed,index,next;
  for(const s of stops){
    if(s.d>tracked.d&&!next)next=s;
    for(const {i} of group?racers:[tracked]){
      const t=s.times[i];
      if(t<=elapsed&&t>latest){latest=t;passed=s;index=i}
    }
  }
  // Derived entirely from the clock, so seeking back cannot retain a stale passage.
  if(passed&&elapsed-latest<Math.max(5,Math.min(3*rate,360))){
    const runner=labels?.[index]||'Löpare '+(index+1);
    return {stop:passed,passed:true,main:runner+' passerade · '+passed.title,
      detail:(passed.measured[index]?'Tid ':'Cirka ')+clock(latest)};
  }
  if(!next)return {main:group&&racers.at(-1).d<stops.at(-1).d?'Ledaren har passerat sista kontrollen':'Alla kontroller passerade',detail:'Mot mål'};
  const delta=Math.max(0,next.d-tracked.d);
  const remaining=delta>=1000?(delta/1000).toFixed(1).replace('.',',')+' km':Math.ceil(delta)+' m';
  return {stop:next,main:next.title,detail:remaining+' kvar'+(group?' för ledaren':'')};
}

// Pins are painted before athletes. Keep the point on the route, move the
// badge aside on approach and keep its label clear of other badges.
export function paintCheckpoints(g,project,stops,status,w,h,overview){
  const used=[];
  const projected=[];
  g.save();g.font='600 12px system-ui';g.textAlign='left';g.lineJoin='round';
  for(const s of stops){
    const [x,y]=project(s.point);
    if(!(x>=0&&x<w&&y>=0&&y<h))continue;
    projected.push([x,y]);
    const active=s===status.stop,water=Boolean(s.water);
    const color=water?'#66e2ff':'#ffd76c',ink='#082328';
    const text=s.displayName||(overview?distance(s.d):(s.water||'Mellantid')+' · '+distance(s.d));
    const width=Math.ceil(g.measureText(text).width)+32;
    const dir=x+width+28<w?1:-1;
    let box;
    for(const dy of [-52,36,-84,68]){
      const left=Math.max(4,Math.min(w-width-4,dir===1?x+22:x-width-22));
      const top=y+dy-12;
      if(top<3||top+24>h-41||left<0||left+width>w-4)continue;
      if(left+width>w-60&&Math.abs(top+12-h/2)<62)continue;
      if(used.some(b=>left<b.right+4&&left+width+4>b.left&&top<b.top+28&&top+28>b.top))continue;
      box={left,right:left+width,top};used.push(box);break;
    }
    const cx=box?box.left+13:Math.min(w-12,Math.max(12,x+dir*15));
    const cy=box?box.top+12:Math.max(12,y-19);
    for(const edge of [true,false]){
      g.strokeStyle=edge?ink:color;g.lineWidth=edge?4:2;
      g.beginPath();g.moveTo(x,y);g.lineTo(cx,cy);g.stroke();
    }
    g.fillStyle=ink;g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();
    g.fillStyle=color;g.beginPath();g.arc(x,y,3,0,Math.PI*2);g.fill();
    g.beginPath();
    if(box)g.roundRect(box.left,box.top,width,24,8);
    else g.arc(cx,cy,10,0,Math.PI*2);
    g.fillStyle=ink;g.fill();g.lineWidth=active?2:1;g.strokeStyle=active?'#fff':color;g.stroke();
    if(box){g.fillStyle='#f7fffa';g.fillText(text,box.left+24,cy+4)}
    g.fillStyle=g.strokeStyle=color;g.lineWidth=1.8;
    if(water){
      g.beginPath();g.moveTo(cx,cy-7);
      g.bezierCurveTo(cx-2,cy-3,cx-6,cy,cx-5,cy+3);
      g.bezierCurveTo(cx-3,cy+9,cx+5,cy+7,cx+5,cy+2);
      g.quadraticCurveTo(cx+5,cy,cx,cy-7);g.fill();
    }else{
      g.beginPath();g.arc(cx,cy+1,5.5,0,Math.PI*2);
      g.moveTo(cx-2,cy-7);g.lineTo(cx+2,cy-7);
      g.moveTo(cx,cy-2);g.lineTo(cx,cy+1);g.lineTo(cx+2.5,cy+2);g.stroke();
    }
  }
  g.restore();
  return projected;
}
