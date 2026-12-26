// Orthographic projection is affine. The projected box of a block contains
// every edge of that block, including long crossings with both ends outside.
// Adjacent blocks share one vertex. Separate GPX segments never share a pen.
const cache=new WeakMap();
function index(points){
  if(cache.has(points))return cache.get(points);
  const blocks=[];
  for(let start=0;start+1<points.length;start+=32){
    const end=Math.min(start+32,points.length-1);
    let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
    for(let i=start;i<=end;i++){
      const p=points[i];
      west=Math.min(west,p[0]);east=Math.max(east,p[0]);
      south=Math.min(south,p[1]);north=Math.max(north,p[1]);
    }
    blocks.push({start,end,lon:(east+west)/2,lat:(north+south)/2,
      halfX:(east-west)*111195/2,halfY:(north-south)*111195/2});
  }
  cache.set(points,blocks);
  return blocks;
}

export function createRouteTrace(segments){
  // New terrain window, same immutable route index. Only sample heights
  // for blocks that can enter the viewport at the current orientation.
  const paths=segments.map(points=>({points,blocks:index(points),samples:[]}));
  return function trace(ctx,altitude,center,w,h,scale,k,c,s,cosPitch,sinPitch,base,verticalScale){
    const mx=(w/2+8)/scale,my=(h/2+8)/scale;
    const ac=Math.abs(c),as=Math.abs(s);
    for(const {points,blocks,samples} of paths){
      let last=-1;
      for(let j=0;j<blocks.length;j++){
        const {start,end,lon,lat,halfX,halfY}=blocks[j];
        const cx=(lon-center[0])*111195*k,cy=(center[1]-lat)*111195;
        if(Math.abs(cx*c-cy*s)>mx+halfX*k*ac+halfY*as)continue;
        if(!samples[j]){
          const z=new Float64Array(end-start+1);
          let low=Infinity,high=-Infinity;
          for(let i=start;i<=end;i++){
            const height=altitude(points[i]);
            z[i-start]=height;
            low=Math.min(low,height);high=Math.max(high,height);
          }
          samples[j]={z,mid:(low+high)/2,halfZ:(high-low)/2};
        }
        const {z,mid,halfZ}=samples[j];
        const yCenter=(cx*s+cy*c)*cosPitch-(mid-base)*verticalScale*sinPitch;
        const dy=(halfX*k*as+halfY*ac)*Math.abs(cosPitch)+halfZ*Math.abs(verticalScale*sinPitch);
        if(Math.abs(yCenter)>my+dy)continue;
        for(let i=last===start?start+1:start;i<=end;i++){
          const point=points[i],x=(point[0]-center[0])*111195*k,y=(center[1]-point[1])*111195;
          const px=w/2+scale*(x*c-y*s),py=h/2+scale*((x*s+y*c)*cosPitch-(z[i-start]-base)*verticalScale*sinPitch);
          if(i===start)ctx.moveTo(px,py);else ctx.lineTo(px,py);
        }
        last=end;
      }
    }
  };
}
