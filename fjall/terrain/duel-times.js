export function clock(seconds) {
  // Summing frame deltas can leave an integral chip second a few
  // nanoseconds short. Round only the display input to microseconds.
  const t=Math.floor(Math.round(seconds*1e6)/1e6);
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export function timelines(text,length) {
  const lines=text.trim().split(/\n/).filter(line=>line.trim());
  if(lines.length<2||lines.length>4)throw Error('Ange två till fyra resultatrader.');
  return lines.map((line,i)=>parseTimeRow(line,length,i));
}
export function parseTimeRow(line,length,i=0){
    const points=[[0,0]];
    // Optional explicit class prefix for anonymised input. Unmarked
    // historical times have no class. Never infer one from order or pace.
    const tag=/^\s*(k|d|f|w|kvinna|dam|female|m|h|man|herr|male)\s*;\s*/i.exec(line);
    if(tag){
      points.figure=/^(m|h|man|herr|male)$/i.test(tag[1])?'man':'woman';
      line=line.slice(tag[0].length);
    }
    const tokens=line.trim().split(/\s+/);
    tokens.forEach((token,j)=>{
      const match=token.match(/^(?:(\d+(?:[.,]\d+)?)=)?(\d+):([0-5]\d):([0-5]\d)$/);
      const fail=()=>{throw Error('Kontrollera rad '+(i+1)+'. Avstånd och tider ska öka och raden ska sluta med en sluttid.')};
      if(!match||Boolean(match[1])===(j===tokens.length-1))fail();
      const distance=match[1]?1000*Number(match[1].replace(',','.')):length;
      const seconds=3600*Number(match[2])+60*Number(match[3])+Number(match[4]);
      const last=points.at(-1);
      if(distance<=last[0]||distance>length||seconds<=last[1]||!Number.isSafeInteger(seconds))fail();
      points.push([distance,seconds]);
    });
    return points;
}
export function interpolate(points,value,axis) {
  const other=1-axis;
  if(value>=points.at(-1)[axis])return points.at(-1)[other];
  let lo=0,hi=points.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(points[mid][axis]<=value)lo=mid;else hi=mid;
  }
  const a=points[lo],b=points[hi];
  return a[other]+(b[other]-a[other])*(value-a[axis])/(b[axis]-a[axis]);
}
export function simulate(count,length) {
  return Array.from({length:count},(_,i)=>{
    const points=[[0,0]];
    // These identities belong only to the simulated example.
    points.figure=['woman','man','woman','man','man','woman','woman','man'][i];
    for(let d=0;d<length;d+=150){
      const next=Math.min(length,d+150);
      const pace=.39+.002*i+.046*Math.sin(d/325+i*1.65)+.016*Math.cos(d/1200+i);
      points.push([next,points.at(-1)[1]+(next-d)*pace]);
    }
    return points;
  });
}
