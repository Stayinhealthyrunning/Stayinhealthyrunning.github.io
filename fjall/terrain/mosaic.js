import {loadImage,canvasFor,skiPatch} from './ski.js';
import {roads} from './roads.js';

async function networkFor(base){
  const res=await fetch(base+'roads.json');
  if(!res.ok)throw Error('Vägnät saknas');
  return roads(await res.json());
}

// Keep masks and intermediate canvases on the worker. When worker canvas
// isn't available, use the same drawing code with the page's road network.
export async function makeMosaic({size:[width,height],tile,mosaic},shared){
  const {base,sourceMeta,surface,pondList,groundBoxes,tiles,factor:fullFactor,illustration}=mosaic;
  const known=new Set(tiles.map(([x,y])=>x+','+y));
  const [original,network,ground,mask,water,ponds]=await Promise.all([
    shared?.original??loadImage('relief/'+sourceMeta.file),
    shared?.network??networkFor(base),loadImage(base+'ski-ground.webp'),
    loadImage(base+'ski-mask.png'),loadImage(base+'duel-water.png'),loadImage(base+'ponds.png')
  ]);
  if(water.width!==width||water.height!==height)throw Error('Fel storlek på vattenmask');
  const ski={ground,groundBoxes,mask,network,features:[]};
  const cache = new Map();
  let cacheLimit=128;
  function bitmap(x,y,material=false,factor=fullFactor) {
    const key=x+','+y;
    if (!known.has(key)) return null;
    if(material&&!surface.tiles[key])return null;
    const prefix=material?'surface/':'',id=prefix+key+(material?'':':'+factor);
    if (!cache.has(id)) {
      const url=base+prefix+x+'-'+y+'.webp?v='+sourceMeta.sha256.slice(0,12);
      const entry=loadImage(url).then(im=>{
        // Retain only the display resolution of wide ground tiles.
        // Match the mosaic's CPU canvas filter and integer pixel alignment.
        if(material||factor>=fullFactor||im.width!==tile*fullFactor||im.height!==tile*fullFactor)return im;
        const scaled=canvasFor(tile*factor);
        scaled.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,scaled.width,scaled.height);
        im.close?.();
        return scaled;
      }).catch(err=>{if(cache.get(id)===entry)cache.delete(id);throw err;});
      cache.set(id,entry);
      if(cache.size>cacheLimit) cache.delete(cache.keys().next().value);
    }
    const hit=cache.get(id);
    cache.delete(id);cache.set(id,hit);
    return hit;
  }

  return async function draw({x0,y0,cells,count,side,factor}){
    cacheLimit=mosaic.compact?2*(count*count+2*count-1):Math.max(128,2*(count*count+2*count-1));
    while(cache.size>cacheLimit)cache.delete(cache.keys().next().value);
    const [tiles,materials]=await Promise.all([false,true].map(layer=>
      Promise.all(cells.map(([x,y])=>bitmap(x,y,layer,factor)))));
    const photo=canvasFor(side*factor);
    const g=photo.getContext('2d',{willReadFrequently:true});
    const dst=tile*factor;
    const complete=tiles.every(im=>im&&im.width===dst&&im.height===dst);
    if(!complete){
      g.drawImage(original,-x0*factor,-y0*factor,width*factor,height*factor);
    }
    tiles.forEach((im,i)=>{if(im){
      const [x,y]=cells[i];
      g.drawImage(im,i%count*dst,Math.floor(i/count)*dst,Math.min(tile,width-x*tile)*factor,Math.min(tile,height-y*tile)*factor);
    }});
    let originalPatch;
    if(!illustration){
      originalPatch=canvasFor(photo.width);
      // Copy the registered RGB tiles before drawing any illustrative overlays.
      originalPatch.getContext('2d').drawImage(photo,0,0);
    }
    // The full bilinear footprint is inside the water mask. Draw from
    // global coordinates for identical shorelines across window edges.
    g.drawImage(water,-x0*factor,-y0*factor,width*factor,height*factor);
    for(const [x,y,u,v,w,h] of pondList){
      if(x>=x0+side||y>=y0+side||x+w/4<=x0||y+h/4<=y0)continue;
      g.drawImage(ponds,u,v,w,h,(x-x0)*factor,(y-y0)*factor,w*factor/4,h*factor/4);
    }
    const skiScene=skiPatch(ski,g,x0,y0,side,factor,()=>{
      const k=factor/surface.factor;
      materials.forEach((im,i)=>{
        if(!im)return;
        const [u,v]=surface.tiles[cells[i].join(',')];
        g.drawImage(im,i%count*dst+u*k,Math.floor(i/count)*dst+v*k,im.width*k,im.height*k);
      });
    });
    // Transfer a single pixel buffer. No frame-thread canvas readback.
    const texture=shared?photo:{width:photo.width,height:photo.height,
      rgba:new Uint8Array(g.getImageData(0,0,photo.width,photo.height).data.buffer)};
    return {photo:texture,complete,coverage:tiles.filter(Boolean).length/tiles.length,
      originalPatch,mask:skiScene.mask,verge:skiScene.verge};
  };
}
