// Inputs are sorted by race distance. Only the illustration moves back along
// the course. Never apply its offset to the timing, camera or position dots.
export function singleFile(racers,scale,zoom,viewport,previous,dt,length=Infinity,size=1){
  const first=racers[0].d;
  const spacing=Math.min(36*size,Math.min(43,viewport*.115)*size/scale,first/Math.max(1,racers.length-1))
    * Math.max(0,Math.min(1,(zoom-.7)/.3));
  let front=Infinity;
  const positions=[];
  for(const {i,d} of racers){
    const target=Math.max(0,Math.min(d,front-spacing));
    front=target;
    const old=previous?.[i];
    // Ease each athlete's own lag through overtakes instead of swapping slots.
    // Forward playback must never pull a figure backwards.
    let at=target;
    if(old&&old.d<=d&&dt!==null){
      const lag=old.d-old.at;
      const change=(d-target-lag)*(1-Math.exp(-dt*5));
      at=Math.max(old.at,Math.min(d,d-lag-change));
    }
    // Release the illustrated queue as each runner approaches the line.
    // Remaining lag cannot exceed half the distance still to run.
    at=Math.max(at,d-.5*Math.max(0,length-d));
    positions[i]={d,at};
  }
  return positions;
}

// Resize the illustration as a group when the pack is tight. Measured
// distance avoids size oscillation when the helicopter changes heading.
export function packScale(racers){
  let nearest=Infinity;
  for(let i=1;i<racers.length;i++)nearest=Math.min(nearest,racers[i-1].d-racers[i].d);
  const t=Math.max(0,Math.min(1,(nearest-18)/54));
  return .72+.28*t*t*(3-2*t);
}

// Work only in screen space, after projecting both the art and timing dots.
// A row belongs to a pack, not a rank. Preserve ID order through an overtake.
export function numberRows(actors,detailed,w,h,bodyScale=1){
  const compact=detailed&&bodyScale<=.4;
  const lift=detailed?(compact?13:18)+60*bodyScale:19;
  const spacing=compact?18:24, radius=compact?10:13;
  const visible=actors.filter(a=>a.x>=0&&a.x<=w&&a.y>=0&&a.y<=h);
  function row(members){
    const xs=members.map(a=>a.x), ys=members.map(a=>a.y);
    const half=(members.length-1)*spacing/2+radius;
    const x=Math.min(w-half,Math.max(half,(Math.min(...xs)+Math.max(...xs))/2));
    const top=Math.min(...ys)-lift;
    const y=top>=radius?top:Math.min(h-radius,Math.max(...ys)+21);
    return {x,y,half,members};
  }
  function covers(r,other){
    return other.members.some(a=>Math.abs(a.x-r.x)<r.half+13 &&
      r.y>a.y-lift+1 && r.y<a.y+18);
  }
  const groups=visible.map(a=>row([a]));
  // Each merge removes a row. At most three merges even at a shared start.
  for(let i=0;i<groups.length;i++){
    for(let j=i+1;j<groups.length;j++){
      const a=groups[i],b=groups[j];
      if((Math.abs(a.x-b.x)<a.half+b.half&&Math.abs(a.y-b.y)<2*radius)||
          covers(a,b)||covers(b,a)){
        groups[i]=row([...a.members,...b.members]);
        groups.splice(j,1);
        i=-1;
        break;
      }
    }
  }
  return groups.map(({x,y,members})=>({
    x,y,ids:members.map(a=>a.i).sort((a,b)=>a-b),spacing
  }));
}

// Arc slots belong to runner IDs, so overtaking cannot swap colours.
// Each arc is centred on its own projected fix, even for an exact tie.
export function positionRings(dots){
  const rings=[];
  for(const {i,x,y} of dots){
    let nearest=Infinity;
    for(const p of dots)if(p.i!==i)nearest=Math.min(nearest,Math.hypot(x-p.x,y-p.y));
    if(nearest>=9)continue;
    const t=Math.min(1,(9-nearest)/6);
    const step=2*Math.PI/dots.length, start=-Math.PI/2+i*step;
    rings.push({i,x,y,start:start+.08,end:start+step-.08,alpha:t*t*(3-2*t)});
  }
  return rings;
}

export function paintPositions(g,dots,colors,size=1){
  const dotScale=Math.max(.55,Math.min(1,size));
  for(const {i,x,y} of dots){
    g.beginPath();g.arc(x,y,4.2*dotScale,0,Math.PI*2);
    g.fillStyle=colors[i];g.fill();
    g.lineWidth=1.6*dotScale;g.strokeStyle='#071914';g.stroke();
  }
  const rings=positionRings(dots);
  if(!rings.length)return;
  g.save();
  g.lineCap='butt';
  for(const edge of [true,false]){
    g.lineWidth=(edge?4.8:3)*dotScale;
    for(const {i,x,y,start,end,alpha} of rings){
      g.globalAlpha=alpha;
      g.strokeStyle=edge?'#071914':colors[i];
      g.beginPath();g.arc(x,y,7.2*dotScale,start,end);g.stroke();
    }
  }
  g.restore();
}
