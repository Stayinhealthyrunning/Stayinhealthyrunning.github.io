// The Canvas fallback has no GPU sprite batch. Blend the same atlas in
// back-to-front order directly into the opaque ground buffer for wide views.
// Use premultiplied mip levels so tiny trees keep their needles and colour.
function levels(atlas){
  const canvas=document.createElement('canvas');
  canvas.width=atlas.width;canvas.height=atlas.height;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.drawImage(atlas,0,0);
  let pixels=g.getImageData(0,0,canvas.width,canvas.height).data;
  for(let i=0;i<pixels.length;i+=4){
    const a=pixels[i+3]/255;
    pixels[i]*=a;pixels[i+1]*=a;pixels[i+2]*=a;
  }
  const result=[];
  for(let size=256;size>=4;size/=2){
    result.push(pixels);
    if(size===4)break;
    const stride=size*5*4,next=new Uint8ClampedArray(pixels.length/4);
    for(let y=0,d=0;y<4*size;y+=2)for(let x=0;x<stride;x+=8){
      let j=y*stride+x;
      for(let k=0;k<4;k++,j++)
        next[d++]=(pixels[j]+pixels[j+4]+pixels[j+stride]+pixels[j+stride+4])*.25;
    }
    pixels=next;
  }
  return result;
}

export function paintSoftware(cache,trees,atlas,scale,opacity){
  if(cache.atlas!==atlas){cache.levels=levels(atlas);cache.atlas=atlas}
  const {data:dst,width:w,height:h}=cache.image;
  for(let i=0;i<trees.length;i++){
    const t=trees[i],width=t[3]*scale,fade=opacity(width);
    if(!fade)continue;
    const height=width*1.4,left=t[0]-width*.5,top=t[1]-height;
    const x0=Math.max(0,Math.ceil(left-.5)),x1=Math.min(w,Math.ceil(left+width-.5));
    const y0=Math.max(0,Math.ceil(top-.5)),y1=Math.min(h,Math.ceil(t[1]-.5));
    const level=Math.min(6,Math.max(0,Math.floor(Math.log2(256/height))));
    const src=cache.levels[level],size=256>>level,stride=size*20;
    const base=((t[2]%5)*4+Math.floor(t[2]/5)*stride)*size;
    const dx=size/width,dy=size/height;
    for(let y=y0;y<y1;y++){
      const v=Math.max(0,Math.min(size-1.000001,(y+.5-top)*dy-.5));
      const row=Math.floor(v),fy=v-row;
      let d=(y*w+x0)*4;
      for(let x=x0;x<x1;x++,d+=4){
        const u=Math.max(0,Math.min(size-1.000001,(x+.5-left)*dx-.5));
        const col=Math.floor(u),fx=u-col,j=base+row*stride+col*4,k=j+stride;
        const a=(1-fx)*(1-fy)*fade,b=fx*(1-fy)*fade,c=(1-fx)*fy*fade,e=fx*fy*fade;
        const alpha=src[j+3]*a+src[j+7]*b+src[k+3]*c+src[k+7]*e;
        if(!alpha)continue;
        const remain=1-alpha/255,out=alpha+dst[d+3]*remain;
        const old=dst[d+3]*remain/out,mul=255/out;
        for(let l=0;l<3;l++)
          dst[d+l]=dst[d+l]*old+(src[j+l]*a+src[j+l+4]*b+src[k+l]*c+src[k+l+4]*e)*mul;
        dst[d+3]=out;
      }
    }
  }
}
