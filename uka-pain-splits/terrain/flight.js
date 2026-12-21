// Orthographic camera: the centre ray extends from the focus toward the viewer.
// A linear triangle can only set a new maximum climb angle at an edge crossing.
// Check all three edge directions including the renderer's NE–SW diagonal.
const rad=Math.PI/180;
function bracket(a,x){
  let l=0,r=a.length-1;
  while(r-l>1){const j=(l+r)>>1;if(a[j]<=x)l=j;else r=j}
  return [l,(x-a[l])/(a[r]-a[l])];
}
// These buffers are private to the synchronous ray test. Do not retain
// previous meshes after the renderer has handed off to the next window.
const axes=new WeakMap();
export function clearTilt({map,height},focus,bearing,vertical,frame){
  const [w,s,e,n]=map.bounds,xs=map.x_pixels,ys=map.y_pixels,C=xs.length;
  const x=(focus[0]-w)/(e-w)*map.width-.5,y=(n-focus[1])/(n-s)*map.height-.5;
  if(x<xs[0]||x>xs.at(-1)||y<ys[0]||y>ys.at(-1))return 0;
  const [i,u]=bracket(xs,x),[j,v]=bracket(ys,y),k=j*C+i;
  const z=u+v<=1?height[k]*(1-u-v)+height[k+1]*u+height[k+C]*v:
    height[k+C+1]*(u+v-1)+height[k+C]*(1-u)+height[k+1]*(1-v);
  const dx=111195*Math.cos(focus[1]*rad)*(e-w)/map.width,dy=111195*(n-s)/map.height;
  const a=Math.sin(bearing*rad),b=Math.cos(bearing*rad);
  let buffers=axes.get(map);
  if(!buffers){
    buffers={X:new Float64Array(C),Y:new Float64Array(ys.length)};
    axes.set(map,buffers);
  }
  const {X,Y}=buffers;
  for(let col=0;col<C;col++)X[col]=(xs[col]-x)*dx;
  for(let row=0;row<ys.length;row++)Y[row]=(ys[row]-y)*dy;
  let rise=0;
  function edge(l,r,t,q,h1,h2){
    const from=l*b-t*a,to=r*b-q*a;
    if((from>0&&to>0)||(from<0&&to<0))return;
    if(from===to)return; // collinear endpoints also meet transverse edges
    const f=from/(from-to);
    const d=(l+(r-l)*f)*a+(t+(q-t)*f)*b;
    if(d>1e-6)rise=Math.max(rise,vertical*(h1+(h2-h1)*f-z)/d);
  }
  // Only edges whose projected horizontal interval crosses zero can
  // obstruct the view. Search the sorted grid axis, including both ends
  // of ties, plus the preceding cell for horizontal and diagonal edges.
  const sign=b<0?-1:1;
  function bound(target,upper){
    let lo=0,hi=C;
    while(lo<hi){
      const mid=(lo+hi)>>1,value=X[mid]*b*sign;
      if(value<target||(upper&&value===target))lo=mid+1;
      else hi=mid;
    }
    return lo;
  }
  // Along the forward ray, Y equals distance * cos(bearing). Rows fully
  // behind it cannot contain a positive-distance intersection.
  const first=b>1e-10?Math.max(0,j-1):0;
  const lastRow=b< -1e-10?Math.min(j+2,Y.length):Y.length;
  for(let row=first;row<lastRow;row++){
    const t=Y[row]*a*sign,q=(Y[row+1]??Y[row])*a*sign;
    const start=Math.max(0,bound(Math.min(t,q),false)-1);
    const end=bound(Math.max(t,q),true);
    for(let col=start;col<end;col++){
      const p=row*C+col,L=X[col],R=X[col+1],T=Y[row],B=Y[row+1];
      if(R!==undefined)edge(L,R,T,T,height[p],height[p+1]);
      if(B!==undefined)edge(L,L,T,B,height[p],height[p+C]);
      if(R!==undefined&&B!==undefined)edge(R,L,T,B,height[p+1],height[p+C]);
    }
  }
  // Extra clearance of 18 visual metres per 100 horizontal metres.
  let cap=Number.isFinite(rise)?Math.atan2(1,rise+.18):0;
  if(frame){
    // Clip the projected perimeter to the viewport width. Keep both ends
    // of every clipped segment above or below the image, with overscan.
    const [halfW,halfH]=frame;
    let cosCap=Math.cos(cap),sinCap=Math.sin(cap);
    function perimeter(i,j,l,r){
      const x=X[i]*b-Y[j]*a,dx=X[l]*b-Y[r]*a-x;
      const y=X[i]*a+Y[j]*b,dy=X[l]*a+Y[r]*b-y;
      if(!dx&&Math.abs(x)>halfW)return;
      const p=dx?(-halfW-x)/dx:0,q=dx?(halfW-x)/dx:1;
      const lo=Math.max(0,Math.min(p,q)),hi=Math.min(1,Math.max(p,q));
      if(lo>hi)return;
      for(let end=0;end<2;end++){
        const f=end?hi:lo;
        const d=y+dy*f;
        const h=vertical*((1-f)*height[j*C+i]+f*height[r*C+l]-z)*Math.sign(d);
        // Already outside the viewport at the tightest angle found.
        if(Math.abs(d)*cosCap-h*sinCap>halfH+1e-6)continue;
        const limit=Math.acos(Math.min(1,halfH/Math.hypot(d,h)))-Math.atan2(h,Math.abs(d));
        if(limit<cap){
          cap=Math.max(0,limit);
          cosCap=Math.cos(cap);sinCap=Math.sin(cap);
        }
      }
    }
    const last=Y.length-1;
    for(let i=1;i<C;i++){
      perimeter(i-1,0,i,0);perimeter(i-1,last,i,last);
    }
    for(let j=1;j<=last;j++){
      perimeter(0,j-1,0,j);perimeter(C-1,j-1,C-1,j);
    }
  }
  return cap/rad;
}
export function sweep(seconds){
  // Cubing a sine holds the camera close to the rear axis through
  // most of each 64-second cycle. Side motion peaks below 3 degrees/s.
  return 26*Math.sin(seconds*Math.PI/32)**3;
}
export function turn(current,target,dt){
  const change=((target-current)%360+540)%360-180;
  return current+Math.sign(change)*Math.min(12*dt,Math.abs(change)*(1-Math.exp(-dt*1.15)));
}

// A wide group already pulls the camera back. Use only the remaining room
// for the sweep, never zooming closer than the normal group framing.
export function groupFlightScale(w,h,gap,widen,tileMetres){
  const close=Math.min(w/245,h/190)/widen;
  const pack=.61*Math.min(w,h)/Math.max(1,gap);
  // A 3x3 mosaic extends at least one tile beyond its central cell.
  // Reserve room for overscan and half-pixel edges at a handoff.
  const floor=.55*Math.hypot(w,h)/(.96*tileMetres);
  return Math.min(close,pack,Math.max(pack/widen,floor));
}

// Do not enter a wider LOD for only a few frames at a tile centre.
// Require the full footprint to fit even at the next cell boundary.
export function flightDetail(w,h,scale,group,complete,tileMetres){
  return Math.max(w,h)/scale<900 ||
    Boolean(group&&complete&&.55*Math.hypot(w,h)/scale<=.98*tileMetres);
}

// Reserve headroom at the edge of a 5x5 window and avoid repeated switches.
export function groupView(w,h,gap,tileMetres,previous){
  const short=Math.min(w,h);
  const ceiling=Math.min(450,.61*short*1.94*tileMetres/(.55*Math.hypot(w,h)));
  if(gap>ceiling*(previous==='map' ? .92 : 1))return 'map';
  return gap>Math.min(225,ceiling*.46)*(previous==='wide' ? .83 : 1)?'wide':'near';
}

// Plan the tilt over a continuous stretch of the course. Sampling only
// the midpoint at 30, 75 and 150 m missed short, steep faces in between.
// Cache the two triangle gradients under each route sample in metres.
function gradientProfile({map,height},track){
  const [w,s,e,n]=map.bounds,xs=map.x_pixels,ys=map.y_pixels,C=xs.length;
  const dx=111195*Math.cos((n+s)*rad/2)*(e-w)/map.width,dy=111195*(n-s)/map.height;
  const bins=new Map();
  return distance=>{
    if(bins.has(distance))return bins.get(distance);
    const [lon,lat]=track.position(distance);
    const x=(lon-w)/(e-w)*map.width-.5,y=(n-lat)/(n-s)*map.height-.5;
    if(x<xs[0]||x>xs.at(-1)||y<ys[0]||y>ys.at(-1))return;
    const [i]=bracket(xs,x),[j]=bracket(ys,y),k=j*C+i;
    const ux=dx*(xs[i+1]-xs[i]),uy=dy*(ys[j+1]-ys[j]);
    const a=height[k],b=height[k+1],c=height[k+C],d=height[k+C+1];
    const slopes=[(b-a)/ux,(c-a)/uy,(d-c)/ux,(d-b)/uy];
    bins.set(distance,slopes);
    return slopes;
  };
}

// A gradient's projection on the sightline can increase while turning.
// Search an angular range to allow for heading changes before arrival.
function forecast(sample,track,distances,bearing,vertical,speed,desired){
  const a=Math.sin(bearing*rad),b=Math.cos(bearing*rad);
  let cap=desired;
  const reach=Math.min(450,Math.max(45,speed*2.35)),step=5;
  for(const distance of distances){
    const end=Math.min(track.length,distance+reach);
    for(let d=Math.floor(distance/step)*step;d<=end;d+=step){
      const slopes=sample(d);
      if(!slopes)continue;
      const seconds=Math.max(0,d-distance-18)/Math.max(20,speed);
      const arc=Math.min(Math.PI*.5,(22+seconds*48)*rad);
      const sin=Math.sin(arc),cos=Math.cos(arc);
      for(let j=0;j<4;j+=2){
        const x=slopes[j],y=slopes[j+1];
        const along=x*a+y*b,across=Math.abs(x*b-y*a);
        const rise=along*sin>=across*cos?Math.hypot(x,y):along*cos+across*sin;
        if(rise<=0)continue;
        const safe=Math.atan2(1,rise*vertical+.18)/rad;
        cap=Math.min(cap,safe-2.5+seconds*5);
      }
    }
  }
  return Math.max(0,cap);
}

// A new mosaic moves one edge a full tile towards the runners. Before
// changing cells, inspect that edge inside the current mesh. For a point
// to appear on screen its lateral offset cannot exceed halfW. Its shortest
// possible forward distance at any heading follows from Pythagoras.
function edgeForecast({map,height,radius},center,vertical,frame,speed){
  if(!frame)return 90;
  const [w,s,e,n]=map.bounds,xs=map.x_pixels,ys=map.y_pixels,C=xs.length,R=ys.length;
  const [halfW,halfH]=frame;
  const x=(center[0]-w)/(e-w)*map.width-.5,y=(n-center[1])/(n-s)*map.height-.5;
  const dx=111195*Math.cos(center[1]*rad)*(e-w)/map.width,dy=111195*(n-s)/map.height;
  const [i]=bracket(xs,x),[j]=bracket(ys,y),z=height[j*C+i];
  const count=2*radius+1;
  const reach=Math.max(60,Math.min(400,speed*2.7));
  let limit=90;
  function line(horizontal,index,offset){
    if(offset>reach)return;
    const axis=horizontal?xs:ys;
    const across=horizontal?(ys[index]-y)*dy:(xs[index]-x)*dx;
    const along=horizontal?x:y,step=horizontal?dx:dy;
    const q=(Math.abs(across)+offset)**2-halfW*halfW;
    const delay=Math.max(0,offset-20)/Math.max(20,speed);
    for(let k=0;k<axis.length;k++){
      const dz=Math.abs(height[horizontal?index*C+k:k*C+index]-z)*vertical;
      const forward=Math.sqrt(Math.max(0,q+((axis[k]-along)*step)**2));
      // Skip vertices which cannot constrain even the steepest 3D view.
      if(forward*.34-dz>halfH)continue;
      const theta=Math.acos(Math.min(1,halfH/Math.hypot(forward,dz)))-Math.atan2(dz,forward);
      limit=Math.min(limit,Math.max(0,theta/rad)+delay*6);
    }
  }
  line(true,0,0);line(true,R-1,0);line(false,0,0);line(false,C-1,0);
  if(radius>0&&(C-1)%count===0&&(R-1)%count===0){
    const ix=(C-1)/count,iy=(R-1)/count,mid=(count-1)/2;
    line(true,iy,(ys[(mid+1)*iy]-y)*dy);
    line(true,R-1-iy,(y-ys[mid*iy])*dy);
    line(false,ix,(xs[(mid+1)*ix]-x)*dx);
    line(false,C-1-ix,(x-xs[mid*ix])*dx);
  }
  return limit;
}

export function terrainCamera(){
  let lastTerrain,lastDistance,lastAngle,lastVertical,lastFrame,upcoming,sample;
  let velocity=0,hold=0;
  return function({terrain,track,center,target,bearing,vertical,frame,desired,previous,dt,group,speed=100}){
    if(previous===undefined){velocity=0;hold=0}
    if(!desired)return 0;
    let limit=clearTilt(terrain,center,bearing,vertical,frame);
    const distances=[target];
    if(group)for(const {d} of group){
      if(Math.abs(d-target)<5)continue;
      limit=Math.min(limit,clearTilt(terrain,track.position(d),bearing,vertical));
      distances.push(d);
    }
    const footprint=frame?.[0]??0;
    if(terrain!==lastTerrain)sample=gradientProfile(terrain,track);
    if(terrain!==lastTerrain||Math.abs(lastDistance-target)>10||Math.abs(lastAngle-bearing)>2||
       lastVertical!==vertical||Math.abs(lastFrame-footprint)>5||previous===undefined){
      upcoming=Math.max(0,edgeForecast(terrain,center,vertical,frame,speed)-1);
      for(const metres of [30,75,150]){
        const d=Math.min(track.length,target+metres);
        if(d<=target)break;
        const ahead=track.position(d);
        upcoming=Math.min(upcoming,clearTilt(terrain,ahead,bearing,vertical,frame)+(d-target)*.043);
        if(d===track.length)break;
      }
      lastTerrain=terrain;lastDistance=target;lastAngle=bearing;lastVertical=vertical;lastFrame=footprint;
    }
    const goal=Math.min(limit,upcoming,forecast(sample,track,distances,bearing,vertical,speed,desired));
    if(previous===undefined)return goal;
    if(!dt)return Math.min(previous,limit);
    // Ease in, then briefly hold before tilting back. The current safe
    // limit always wins, including after a jump, pause or cold tile load.
    const error=goal-previous;
    hold=error < -.1 ? .55 : Math.max(0,hold-dt);
    const rate=error<0?Math.max(-10,error*4):(hold?0:Math.min(3,error*.9));
    const gain=1-Math.exp(-dt*(error<0?10:4));
    velocity+=(rate-velocity)*gain;
    const next=previous+velocity*dt;
    if(next>limit){velocity=Math.min(0,velocity);hold=.55}
    return Math.max(0,Math.min(limit,desired,next));
  };
}
