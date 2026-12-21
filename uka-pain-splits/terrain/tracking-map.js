// North-up tracking. Derived layers never supply race distances or elevations.
export async function trackingMap(race,network,meta){
  const base='tracking/'+race;
  const image=new Image();
  image.src=base+'.webp';
  const [data]=await Promise.all([fetch(base+'.bin').then(r=>{
    if(!r.ok)throw Error('Höjdkurvor saknas');
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
  }),image.decode()]);
  if(!['bounds','size'].every(k=>data[k].every((v,i)=>v===meta[k][i])))throw Error('Fel kartutsnitt');
  const contours=data.lines.map(([z,pts])=>{
    const path=new Path2D();
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    for(let i=0;i<pts.length;i+=2){
      const x=pts[i],y=pts[i+1];
      if(i)path.lineTo(x,y);else path.moveTo(x,y);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    return {path,l,r,t,b,major:z%100===0};
  });
  const water=new Path2D();
  for(const ring of data.water){
    water.moveTo(ring[0],ring[1]);
    for(let i=2;i<ring.length;i+=2)water.lineTo(ring[i],ring[i+1]);
    water.closePath();
  }
  const [west,south,east,north]=data.bounds;
  const [width,height]=data.size;
  function paint(g,project,w,h,scale){
    const [x,y]=project([west,north]),[r,b]=project([east,south]);
    const ux=(r-x)/width,uy=(b-y)/height;
    const visible=p=>p.r*ux+x>=-4&&p.l*ux+x<=w+4&&p.b*uy+y>=-4&&p.t*uy+y<=h+4;
    g.save();
    g.translate(x,y);g.scale(ux,uy);
    g.lineCap='round';g.lineJoin='round';
    for(const c of contours){
      if(!visible(c)||(!c.major&&scale<.09))continue;
      g.lineWidth=(c.major?1.35:.8)/ux;
      g.strokeStyle=c.major?'#162f2b88':'#203a3260';
      g.stroke(c.path);
    }
    g.fillStyle='#35879f';g.fill(water,'evenodd');
    g.lineWidth=1/ux;g.strokeStyle='#235b6d';g.stroke(water);
    const roads=network.filter(p=>visible(p)&&(!p.trail||scale>.13));
    for(const edge of [true,false]){
      for(const p of roads){
        if(p.trail&&edge)continue;
        g.lineWidth=Math.max(p.width,(p.trail?1:1.75)/ux)+(edge?1.8/ux:0);
        g.strokeStyle=edge?'#263f38a8':p.trail?'#eee0b782':'#ded4bd';
        g.stroke(p.path);
      }
    }
    g.restore();
  }
  // While rotating, the flat vector transform is invalid. Drape the same
  // layers on the WebGL mesh instead. Keep the unpainted source for the
  // final north-up view where screen-space vectors are sharper.
  let draped;
  function transition(){
    if(!draped){
      const c=document.createElement('canvas');
      c.width=width;c.height=height;
      const ctx=c.getContext('2d');
      ctx.drawImage(image,0,0,width,height);
      const pixel=([lon,lat])=>[(lon-west)*width/(east-west),(north-lat)*height/(north-south)];
      paint(ctx,pixel,width,height,height/((north-south)*111195));
      draped=c;
    }
    return draped;
  }
  return {image,paint,transition};
}

export function mapKey(g,w,h,scale){
  const unit=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000].filter(m=>scale*m<=Math.min(w*.24,112)).at(-1)||1;
  const span=unit*scale;
  g.save();
  g.translate(w-14,h-14);
  g.fillStyle='#0a211fee';g.beginPath();g.roundRect(-span-20,-35,span+30,40,7);g.fill();
  g.strokeStyle=g.fillStyle='#fff9de';g.lineWidth=2;
  g.textAlign='center';g.font='600 13px system-ui';
  g.fillText(unit>=1000?unit/1000+' km':unit+' m',-span/2-5,-16);
  g.beginPath();g.moveTo(-span-5,-8);g.lineTo(-span-5,-3);g.lineTo(-5,-3);g.lineTo(-5,-8);g.stroke();
  g.restore();
  g.save();g.translate(w-30,35);
  g.fillStyle='#0a211fee';g.beginPath();g.roundRect(-17,-24,34,49,10);g.fill();
  g.textAlign='center';g.font='bold 13px system-ui';g.fillStyle='#fff9de';g.fillText('N',0,-8);
  g.beginPath();g.moveTo(0,-4);g.lineTo(8,17);g.lineTo(0,12);g.lineTo(-8,17);g.fill();
  g.restore();
}

export function kilometres(g,project,track,spots,w,h,scale){
  const step=Math.max(1,Math.ceil(130/(1000*scale)));
  g.save();g.font='bold 12px system-ui';g.textAlign='center';
  for(let k=step;k*1000<track.length;k+=step){
    const [x,y]=project(track.position(k*1000));
    if(x<34||x>w-40||y<30||y>h-60||spots.some(([u,v])=>Math.abs(x-u)<74&&Math.abs(y-v)<54))continue;
    spots.push([x,y]);
    g.fillStyle='#132b29';g.beginPath();g.roundRect(x-25,y-11,50,22,6);g.fill();
    g.fillStyle='#fff9de';g.fillText(k+' km',x,y+4);
  }
  g.restore();
}
