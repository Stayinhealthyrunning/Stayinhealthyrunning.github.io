import {canvasFor} from './ski.js';
import {paint,roadVerge} from './roads.js';

// UKA's ski-ground layer is empty. The building exclusion mask is the
// red channel of ski-mask.png packed row-major, least significant bit first.
// Keep it packed instead of decoding two 3042 x 3904 images on the phone.
async function exclusions(base,size){
  const res=await fetch(base+'exclusions-v1.bin');
  if(!res.ok)throw Error('mask');
  const bytes=new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if(bytes.length!==Math.ceil(size/8))throw Error('mask size');
  return bytes;
}

function image(url){
  return new Promise((resolve,reject)=>{
    const im=new Image();
    im.onload=()=>resolve(im);
    im.onerror=()=>reject(Error(url));
    im.src=url;
  });
}

export async function mobileMosaic({size:[width,height],tile,mosaic},{original,network}){
  const {base,sourceMeta,surface,pondList,tiles}=mosaic;
  const known=new Set(tiles.map(([x,y])=>x+','+y));
  const optional=job=>job.catch(error=>{console.warn('Kartlager',error);return null});
  const [bits,water,ponds]=await Promise.all([
    optional(exclusions(base,4*width*height)),optional(image(base+'duel-water.png')),optional(image(base+'ponds.png'))
  ]);
  const cache=new Map();
  async function get(path){
    if(cache.has(path)){
      const hit=cache.get(path);cache.delete(path);cache.set(path,hit);return hit;
    }
    const url=base+path+'.webp';
    const value=await image(url+'?v='+sourceMeta.sha256.slice(0,12)).catch(()=>image(url));
    cache.set(path,value);
    if(cache.size>24)cache.delete(cache.keys().next().value);
    return value;
  }

  return async function draw({x0,y0,side,cells,count,factor}){
    const dst=tile*factor,photo=canvasFor(side*factor);
    const g=photo.getContext('2d',{willReadFrequently:true});
    if(!g)throw Error('canvas');
    const queue=cells.map(([x,y],i)=>({x,y,i,key:x+','+y,path:x+'-'+y}))
      .filter(c=>known.has(c.key)).sort((a,b)=>Math.abs(a.i-(cells.length-1)/2)-Math.abs(b.i-(cells.length-1)/2));
    // Draw as images arrive. Wide views never hold two complete tile sets.
    async function layer(material){
      let next=0;
      async function consume(){
        while(next<queue.length){
          const {x,y,i,key,path}=queue[next++];
          const offset=surface.tiles[key];
          if(material&&!offset)continue;
          const im=await optional(get((material?'surface/':'')+path));
          if(!im)continue;
          const left=i%count*dst,top=Math.floor(i/count)*dst;
          if(material){
            const k=factor/surface.factor;
            g.drawImage(im,left+offset[0]*k,top+offset[1]*k,im.width*k,im.height*k);
          }else{
            g.drawImage(im,left,top,Math.min(tile,width-x*tile)*factor,Math.min(tile,height-y*tile)*factor);
            loaded++;
          }
        }
      }
      await Promise.all(Array.from({length:4},consume));
    }
    let loaded=0;
    try{
      g.drawImage(original,x0,y0,side,side,0,0,photo.width,photo.height);
      await layer(false);
      if(!loaded&&queue.length)throw Error('ortofoto');
      if(water)g.drawImage(water,x0,y0,side,side,0,0,photo.width,photo.height);
      if(ponds)for(const [x,y,u,v,w,h] of pondList){
        if(x>=x0+side||y>=y0+side||x+w/4<=x0||y+h/4<=y0)continue;
        g.drawImage(ponds,u,v,w,h,(x-x0)*factor,(y-y0)*factor,w*factor/4,h*factor/4);
      }
      await layer(true);
      paint(g,network,x0,y0,side,factor);
      const n=side*2,c=canvasFor(n);
      let mask,verge;
      try{
        const ctx=c.getContext('2d',{willReadFrequently:true});
        paint(ctx,network,x0,y0,side,2,true);
        mask=ctx.getImageData(0,0,n,n).data;
        ctx.clearRect(0,0,n,n);
        roadVerge(ctx,network,x0,y0,side);
        verge=ctx.getImageData(0,0,n,n).data;
      }finally{c.width=c.height=0}
      if(bits)for(let y=Math.max(0,-2*y0);y<Math.min(n,2*(height-y0));y++){
        const row=(2*y0+y)*2*width+2*x0;
        for(let x=Math.max(0,-2*x0);x<Math.min(n,2*(width-x0));x++){
          const i=row+x;
          if(bits[i>>3]&(1<<(i&7)))mask[4*(y*n+x)]=255;
        }
      }
      return {photo,mask,verge,complete:loaded===cells.length,coverage:loaded/cells.length};
    }catch(error){photo.width=photo.height=0;throw error}
  };
}
