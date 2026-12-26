import {roads,paint,roadVerge} from './roads.js';
// Coordinates use the same registered pixel grid as the summer terrain.
export function canvasFor(side){
  if(typeof document==='undefined')return new OffscreenCanvas(side,side);
  const c=document.createElement('canvas');
  c.width=c.height=side;
  return c;
}
import {tile as readTile} from './atlas.js';
export async function loadImage(url) {
  if(/\/\d+-\d+\.webp/.test(url)){
    const blob=await readTile(url);
    if(typeof document==='undefined')return createImageBitmap(blob);
    const im=new Image();im.src=URL.createObjectURL(blob);
    try{await im.decode();return im}finally{URL.revokeObjectURL(im.src)}
  }
  if(typeof document==='undefined'){
    const res=await fetch(url);
    if(!res.ok)throw Error('Kartbild saknas');
    return createImageBitmap(await res.blob());
  }
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
export async function loadSki(base,rasters=true) {
  const [response, ground, mask] = await Promise.all([
    fetch(base+'ski.json'), rasters&&loadImage(base+'ski-ground.webp'), rasters&&loadImage(base+'ski-mask.png')
  ]);
  if (!response.ok) throw Error('Skidområdets kartlager saknas');
  const data = await response.json();
  const features = [];
  function add(kind, path, detail) {
    const xs=path.map(p=>p[0]), ys=path.map(p=>p[1]);
    features.push({kind,path,detail,box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});
  }
  data.buildings.forEach((path,i)=>add('building',path,data.buildingInfo[i]));
  for(const [road,path] of data.bridges) add('bridge',path,road);
  for(const [kind,,path] of data.lifts) add(kind,path);
  for(const [kind,pos] of data.points) add(kind,[pos]);
  let network=[];
  if(!base.includes('skutan')){
    const response=await fetch(base+'roads.json');
    if(!response.ok)throw Error('Vägnät saknas');
    const data=await response.json();
    network=roads(data);
  }
  return {network,ground,mask,features,groundBoxes:data.groundBoxes,bounds:data.bounds,size:data.size};
}
export function skiPatch(ski, ctx, x, y, side, factor, material) {
  if(!ski) return;
  // Only the transparent piste paint can be skipped. Roads, building
  // exclusions and lifts have independent coverage. Old layers still draw.
  if(!ski.groundBoxes||ski.groundBoxes.some(([l,t,r,b])=>l<x+side&&r>x&&t<y+side&&b>y)){
    ctx.drawImage(ski.ground,x*2,y*2,side*2,side*2,0,0,side*factor,side*factor);
  }
  material?.();
  paint(ctx,ski.network,x,y,side,factor);
  const c=canvasFor(side*2);
  // CPU only: this mask is read immediately to exclude trees. Restrict
  // sampling to this patch, retaining transparent borders at map edges.
  const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(ski.mask,2*x,2*y,c.width,c.height,0,0,c.width,c.height);
  paint(g,ski.network,x,y,side,2,true);
  const pixels=g.getImageData(0,0,c.width,c.height).data;
  g.clearRect(0,0,c.width,c.height);
  roadVerge(g,ski.network,x,y,side);
  const verge=g.getImageData(0,0,c.width,c.height).data;
  const offset=(u,v)=>4*(Math.floor((v-y)*2)*c.width+Math.floor((u-x)*2));
  return {
    mask:pixels,verge,
    excludes:(u,v)=>pixels[offset(u,v)]>0,
    treeSize:(u,v,size)=>verge[offset(u,v)]>0?size*.52:size,
    features:localFeatures(ski,x,y,side)
  };
}
export function localFeatures(ski,x,y,side){
  return ski.features.filter(({box:[w,s,e,n]})=>w<x+side&&e>=x&&s<y+side&&n>=y);
}
export function drawSki(ctx, features, project, gx, gy, scale, tilt) {
  const vertical=scale*Math.sin(tilt);
  const items=[];
  for(const {kind,path,detail} of features){
    const points=path.map(([x,y])=>project([gx(x),gy(y)]));
    if(points.every(([x])=>x< -20)||points.every(([x])=>x>ctx.canvas.clientWidth+20)||
       points.every(([,y])=>y< -20)||points.every(([,y])=>y>ctx.canvas.clientHeight+60))continue;
    items.push({kind,points,detail,depth:Math.max(...points.map(p=>p[1]))});
  }
  items.sort((a,b)=>a.depth-b.depth);
  function shape(pts, offset=0){
    ctx.beginPath();
    pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y-offset):ctx.moveTo(x,y-offset));
  }
  ctx.save();
  for(const {kind,points,detail} of items){
    if(kind==='building'){
      const h=detail[0]*vertical;
      // A restrained contact edge preserves the registered footprint.
      shape(points);ctx.closePath();
      ctx.strokeStyle='#14201d55';ctx.lineWidth=Math.min(4,scale*1.6);ctx.stroke();
      const roof=points.map(([x,y])=>[x,y-h]);
      for(let i=1;i<points.length;i++){
        shape([points[i-1],points[i],roof[i],roof[i-1]]);
        const dx=points[i][0]-points[i-1][0],dy=points[i][1]-points[i-1][1];
        const shade=Math.round(17*Math.abs(dx)/Math.max(.001,Math.hypot(dx,dy)));
        ctx.fillStyle='rgb('+(123+shade)+','+(113+shade)+','+(99+shade)+')';ctx.fill();
      }
      shape(roof);ctx.fillStyle='#63645e';
      if(detail[1] && CSS.supports('color',detail[1])) ctx.fillStyle=detail[1];
      ctx.closePath();ctx.fill();
      ctx.lineWidth=Math.min(1.25,scale*.65);ctx.strokeStyle='#d3c5aa99';ctx.stroke();
    }else if(kind==='bridge'){
      shape(points,vertical);ctx.strokeStyle='#69635a';ctx.lineWidth=Math.max(.65,scale*(['path','footway','cycleway'].includes(detail)?2:5));ctx.stroke();
    }else if(kind==='pylon'||kind==='disused_pylon'||kind==='station'){
      const [x,y]=points[0],h=(kind==='station'?5:8)*vertical;
      ctx.strokeStyle='#555a54';ctx.lineWidth=Math.max(1,scale*(kind==='station'?2.5:.65));
      shape([[x,y],[x,y-h]]);ctx.stroke();
      shape([[x-1.6*scale,y-h],[x+1.6*scale,y-h]]);ctx.stroke();
    }else{
      const high=['chair_lift','gondola','cable_car','mixed_lift'].includes(kind);
      shape(points,(high?8:kind==='magic_carpet'?0:3)*vertical);
      ctx.strokeStyle=high?'#494e4a':'#686b60';ctx.lineWidth=Math.max(.85,scale*.35);ctx.stroke();
    }
  }
  ctx.restore();
}

export function gridTransform(scene) {
  const [west,south,east,north]=scene.bounds, [w,h]=scene.size;
  return [x=>west+x*(east-west)/w, y=>north-y*(north-south)/h];
}
