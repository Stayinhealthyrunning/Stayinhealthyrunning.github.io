import {loadV68Elevation} from './v68-native-relief.js?v=idre26';
import {makeMosaic} from './mosaic.js';
import {buildTreeBlocks} from './tree-culling.js';

// Orbit maps an axis coordinate p to (p + .5) / size. A 3-tile window
// must therefore run from -.5 to size-.5. With eight intervals per tile,
// moving one tile preserves all vertices and diagonals in the overlap.
export function patchAxis(tile,count=3,intervals=8) {
  return Array.from({length:intervals*count+1},(_,i)=>i*tile/intervals-.5);
}

export async function patchData(config,shared){
  const {route,bounds:[w,s,e,n],size:[width,height],map,
  legacyHeight,tile,ranges:canopyRanges,canopy,omit}=config;
  const native=await loadV68Elevation(route).catch(()=>null);
  const omitCrowns=new Set(omit);
  const gx=x=>w+x/width*(e-w),gy=y=>n-y/height*(n-s);
  function bracket(axis,value) {
    let a=0,b=axis.length-1;
    while(b-a>1){const mid=(a+b)>>1;if(axis[mid]<value)a=mid;else b=mid;}
    return [a,Math.max(0,Math.min(1,(value-axis[a])/(axis[b]-axis[a])))];
  }
  function elevation(x,y) {
    const cols=map.x_pixels.length;
    const [i,u]=bracket(map.x_pixels,x/width*map.width-.5),[j,v]=bracket(map.y_pixels,y/height*map.height-.5);
    const k=j*cols+i,h=legacyHeight;
    return u+v<=1?h[k]*(1-u-v)+h[k+1]*u+h[k+cols]*v:h[k+cols+1]*(u+v-1)+h[k+cols]*(1-u)+h[k+1]*(1-v);
  }

  // Same global elevation rule in every overlapping window. The distant
  // mesh uses only the 20m overview derived from the native 1m source.
  async function overview(){
    if(!native)return null;
    const rm=map,[rw,rs,re,rn]=rm.bounds;
    const points=rm.y_pixels.flatMap(y=>rm.x_pixels.map(x=>[rw+(x+.5)/rm.width*(re-rw),rn-(y+.5)/rm.height*(rn-rs)]));
    const result=await native.sample(points,legacyHeight,{overviewOnly:true});
    return result;
  }

  async function grid({x0,y0,count,radius}){
    const axis=patchAxis(tile,count,native?(radius>=4?16:32):8);
    const old=new Float32Array(axis.length**2),points=[];
    let i=0;
    for(const y of axis)for(const x of axis){
      old[i++]=elevation(x0+x+.5,y0+y+.5);
      if(native)points.push([gx(x0+x+.5),gy(y0+y+.5)]);
    }
    const result=native?await native.sample(points,old):{height:old,label:'Copernicus GLO-30 · DSM · EGM2008'};
    return {axis,height:result.height,heightSource:result.label};
  }

  function packTrees({cells,x0,y0,side,speculative,mask,verge}){
    // Adjacent duel windows coexist during prefetch. Allocate one buffer
    // per window, preserving double precision, order and all exclusions.
    const ranges=[];
    let capacity=0;
    for(const [tx,ty] of cells){
      const range=canopyRanges[tx+','+ty];
      if(!range)continue;
      capacity+=(range[1]-range[0])/6;
      ranges.push([tx,ty,range]);
    }
    const data=speculative?new Float64Array(4*capacity):null;
    const trees=data?{data,length:0,byteLength:data.byteLength}:[];
    for(const [tx,ty,range] of ranges){
      for(let offset=range[0];offset<range[1];offset+=6){
        const x=tx*tile+canopy.getUint16(offset,true)/256;
        const y=ty*tile+canopy.getUint16(offset+2,true)/256;
        const pixel=4*(Math.floor((y-y0)*2)*side*2+Math.floor((x-x0)*2));
        if(mask?.[pixel]>0)continue;
        if(omitCrowns.has(Math.floor(y)*width+Math.floor(x)))continue;
        const kind=canopy.getUint8(offset+4);
        const variant=kind<8 ? kind%10 : 10+(kind-8)%10;
        const size=canopy.getUint8(offset+5);
        const scaled=verge?.[pixel]>0?size*.52:size;
        if(data){
          const j=4*trees.length++;
          data[j]=gx(x);data[j+1]=gy(y);data[j+2]=variant;data[j+3]=scaled;
        }else trees.push([gx(x),gy(y),variant,scaled]);
      }
    }
    return {trees,treeBlocks:speculative?buildTreeBlocks(trees):null};
  }
  let layers;
  async function mosaic(args){
    const render=await (layers??=(shared?.renderMosaic??makeMosaic)(config,shared).catch(error=>{layers=null;throw error}));
    const {mask,verge,...image}=await render(args);
    return {...image,...packTrees({...args,mask,verge})};
  }
  return {overview,grid,mosaic};
}
