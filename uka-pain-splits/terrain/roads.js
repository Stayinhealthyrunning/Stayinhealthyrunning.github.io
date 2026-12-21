// One registered centreline for both terrain paint and canopy clearance.
export function roads(data){
 const [w,s,e,n]=data.bounds;
 const metres=(n-s)*111195/data.size[1];
 return data.roads.map(([id,kind,surface,width,measured,points])=>{
   const trail=['path','footway','steps','bridleway'].includes(kind);
   const hard=['asphalt','paved','concrete','paving_stones'].includes(surface);
   const loose=['gravel','fine_gravel','compacted','unpaved','dirt','earth','ground','sand'].includes(surface);
   const color=hard?'#868680':trail?'#a49373':loose?'#b4a288':kind==='track'?'#9b9078':'#99978e';
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
   const path=new Path2D();
   points.forEach(([u,v],i)=>{
     if(i)path.lineTo(u,v);else path.moveTo(u,v);
     l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);
   });
   return {id,path,l,r,t,b,width:width/metres,color,trail,verge:!trail&&width>=3?3.4:0};
 }).sort((a,b)=>a.width-b.width);
}
export function paint(ctx,network,x,y,side,factor,mask=false){
 const local=network.filter(p=>p.r>=x-3&&p.l<=x+side+3&&p.b>=y-3&&p.t<=y+side+3);
 ctx.save();ctx.scale(factor,factor);ctx.translate(-x,-y);
 ctx.lineCap=ctx.lineJoin='round';
 for(const edge of mask?[false]:[true,false]){
   for(const p of local){
     ctx.lineWidth=p.width+(mask?(p.trail?.65:1.35):edge?(p.trail?.11:.32):0);
     ctx.strokeStyle=mask?'white':edge?'#514c3c':p.color;
     ctx.stroke(p.path);
   }
 }
 ctx.restore();
}

// Bound the upright artwork beside vehicle roads, even when a low
// camera angle foreshortens the ground. No change to physical widths.
// The mask shares the terrain grid so trees do not resize on camera turns.
export function roadVerge(ctx,network,x,y,side){
 ctx.save();
 ctx.scale(2,2);ctx.translate(-x,-y);
 ctx.lineCap=ctx.lineJoin='round';
 ctx.strokeStyle='white';
 for(const p of network){
   if(!p.verge||p.r<x-4||p.l>x+side+4||p.b<y-4||p.t>y+side+4)continue;
   ctx.lineWidth=p.width+p.verge;
   ctx.stroke(p.path);
 }
 ctx.restore();
}
