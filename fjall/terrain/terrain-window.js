import {binary} from './atlas.js';
import {textureFactor} from './helicopter-lod.js';
import {paint} from './roads.js';
import {patchData} from './patch-data.js?v=mobile2';
import {makeSampler} from './patch-sampler.js';
import {loadSki,localFeatures} from './ski.js';
import {loadRelief} from './relief.js';
import {indexRoute} from './replay.js';
export {patchAxis} from './patch-data.js';

export async function loadWindow(route,{illustration=false,compact=false}={}) {
  async function json(url) {
    const response=await fetch(url);
    if(!response.ok) throw Error(url);
    return response.json();
  }
  const base = 'detail/'+route.race+'/';
  const [m,baseRelief,ski,surface,shore] = await Promise.all([
    json(base+'index.json'),loadRelief(route.race),loadSki(base,false),json(base+'surface/index.json'),json(base+'shore-crowns.json')
  ]);
  if(surface.factor!==m.factor||!['bounds','size'].every(k=>m[k].every((v,i)=>v===surface[k][i]&&v===shore[k][i])))
    throw Error('Fel kartutsnitt för markmaterial');
  const sourceMeta=await json('relief/'+route.race+'-summer.json');
  if(sourceMeta.sha256!==m.source_sha256)throw Error('Fel årgång på kartunderlaget');
  const original=new Image();original.src='relief/'+sourceMeta.file;
  await original.decode();
  const crowns=new Image();crowns.src='detail/crowns-shaded.webp';
  const canopyResponse=await binary(base+'canopy.bin',route.race==='are'?3:1);
  if(!canopyResponse.ok)throw Error('Trädlager saknas');
  const canopy=new DataView(await canopyResponse.arrayBuffer());
  await crowns.decode();
  const [w,s,e,n] = m.bounds, [width,height] = m.size;
  const tile=m.tile;
  const gx = x => w+x/width*(e-w), gy = y => n-y/height*(n-s);
  const px = lon => (lon-w)/(e-w)*width, py = lat => (n-lat)/(n-s)*height;
  const routeIndex = indexRoute(route.segments);
  // Preserve all v68 graphics. Only the geographic height sampler changes.
  const relief={...baseRelief};
  const {id,race,sha256}=route;
  const config={route:{id,race,sha256},bounds:m.bounds,size:m.size,
    map:relief.map,legacyHeight:relief.height,tile,ranges:m.canopy,canopy,omit:shore.omit,
    mosaic:{compact,base,sourceMeta,surface,pondList:shore.ponds,groundBoxes:ski.groundBoxes,
      tiles:m.tiles,factor:m.factor,illustration}};
  const shared={original,network:ski.network};
  const mobile=illustration&&race==='uka'&&ski.groundBoxes?.length===0&&compact;
  const sampler=mobile
    ?await patchData(config,{...shared,renderMosaic:(await import('./mobile-mosaic.js?v=mobile2')).mobileMosaic})
    :makeSampler(config,illustration,shared);

  const overviewHeight=await sampler.overview();
  if(overviewHeight){
    relief.height=overviewHeight.height;
    relief.heightSource=overviewHeight.label;
  }
  let serial=0;
  async function loadPatch(cx,cy,speculative=false,radius=1,reduced=false) {
    // Keep a full window of imagery and overlays plus one new row and column.
    const count=radius*2+1,side=count*tile;
    const factor=textureFactor(side,reduced?Math.min(4,m.factor):m.factor,radius,compact);
    const ticket=speculative?null:++serial;
    const x0=(cx-radius)*tile,y0=(cy-radius)*tile;
    const cells=Array.from({length:count*count},(_,i)=>[cx-radius+i%count,cy-radius+Math.floor(i/count)]);
    const args={cells,x0,y0,side,speculative,count,factor,radius};
    const [heights,layer]=await Promise.all([sampler.grid({x0,y0,count,radius}),sampler.mosaic(args)]);
    const {photo,complete,coverage,originalPatch,trees,treeBlocks}=layer;
    const skiScene={features:localFeatures(ski,x0,y0,side)};
    if(!speculative&&ticket!==serial)return;
    const {height:mesh,heightSource,axis}=heights;
    return {photo,mobile,radius,complete,coverage,originalPatch,trees,treeBlocks,skiScene,height:mesh,heightSource,
      map:{bounds:[gx(x0),gy(y0+side),gx(x0+side),gy(y0)],width:side,height:side,x_pixels:axis,y_pixels:axis}};

  }
  const overview=document.createElement("canvas");overview.width=width;overview.height=height;
  const context=overview.getContext("2d",{willReadFrequently:illustration});context.drawImage(original,0,0,width,height);
  paint(context,ski.network,0,0,Math.max(width,height),1);
  return {routeIndex,relief,original:illustration?overview:original,crowns,m,ski,width,height,gx,gy,px,py,tile,loadPatch};
}
