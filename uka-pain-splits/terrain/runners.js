// Original illustrative figures. Local axes: right, forward, up. Dimensions in cm.
// Cadence follows display time so accelerated playback does not alias into reverse motion.
const looks=[
  {skin:'#db996d',hair:'#46261c',hat:'#ffede1'},
  {skin:'#a96643',hair:'#241e1b',hat:'#122838'},
  {skin:'#f3b385',hair:'#a55c28',hat:'#ffdc52'},
  {skin:'#e3a377',hair:'#473323',hat:'#f3f5ed'},
  {skin:'#b97656',hair:'#2b211e',hat:'#6bebb8'}
];
export function athlete(g,x,y,i,color,seconds,zoom,yaw,moving,bodyScale=.4,model='neutral'){
  if(bodyScale<=0||zoom<=.7)return;
  const woman=model==='woman',man=model==='man';
  g.save();g.translate(x,y);
  const {skin,hair,hat}=looks[i],ink='#102127',kit='#192738';
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()};
  g.lineCap='round';
  g.translate(0,-Math.max(2,4*bodyScale));
  const detailed=zoom>.7;
  if(detailed){
    g.save();
    const scale=woman?.326:man?.347:.3365;
    g.scale(scale*bodyScale,scale*bodyScale);
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const pt=([a,b,z])=>[a*cos+b*sin,(a*sin-b*cos)*.36-z*.94];
    const blend=(a,b,f)=>a.map((v,k)=>v+(b[k]-v)*f);
    function limb(A,B,r,t,c){
      const [x,y]=pt(A),[u,v]=pt(B);
      g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x));
      const len=Math.hypot(u-x,v-y),m=Math.max(r,t);
      const grad=g.createLinearGradient(0,-m,0,m);
      grad.addColorStop(0,'#00000088');grad.addColorStop(.38,'#ffffff28');grad.addColorStop(.72,'#0000000a');grad.addColorStop(1,'#00000074');
      g.beginPath();g.arc(0,0,r,Math.PI/2,1.5*Math.PI);g.arc(len,0,t,-Math.PI/2,Math.PI/2);g.closePath();
      g.fillStyle=c;g.fill();g.fillStyle=grad;g.fill();g.restore();
    }
    const phase=i*1.63+seconds*(9.25+i*.12);
    const bounce=moving?3.7*Math.cos(2*phase):0,hip=89+bounce;
    const lean=moving?11:2, shoulders=woman?16:man?19:17.5;
    const twist=moving?4*Math.sin(phase):0;
    const sides=sin>0?[-1,1]:[1,-1];
    g.beginPath();g.ellipse(0,1,33,8,0,0,Math.PI*2);g.fillStyle='#06120fb0';g.fill();
    function leg(side){
      const a=phase+(side<0?Math.PI:0);
      const thigh=moving?.32+.62*Math.sin(a):0;
      const shank=moving?-.54+.76*Math.sin(a-1.08):0;
      const A=[side*(woman?10:man?8:9),side*twist,hip];
      const B=[side*8,A[1]+42*Math.sin(thigh),hip-42*Math.cos(thigh)];
      const C=[side*9,B[1]+42*Math.sin(shank),Math.max(6,B[2]-42*Math.cos(shank))];
      const toe=[C[0]+side*2,C[1]+15,C[2]-3];
      limb(B,C,6.1,3.8,skin);limb(blend(B,C,.16),blend(B,C,.54),6.2,5.1,skin);
      limb(blend(B,C,i===1?.4:.72),C,5,4.7,i===2?kit:'#edf1eb');
      limb(C.map((v,j)=>v-(j===2?4:0)),toe,6,5,'#17212b');
      limb(C,[toe[0],toe[1],toe[2]+3],6,4,color);
      limb(A,B,woman?9:10,6.5,skin);
      limb(A,blend(A,B,woman?.55:.47),11,9,kit);
      limb(blend(A,B,.35),blend(A,B,.41),9.7,9.5,color);
    }
    function arm(side){
      const swing=moving?side*Math.sin(phase):0;
      const shoulder=[side*shoulders,lean-side*twist,hip+45];
      const elbow=[side*(shoulders+5),shoulder[1]-10-18*swing,hip+20+6*swing];
      const hand=[side*(shoulders-3),elbow[1]+24-4*swing,elbow[2]+(moving?10-16*swing:-18)];
      limb(shoulder,elbow,6.2,4.3,skin);
      if(!woman||i===2)limb(shoulder,blend(shoulder,elbow,.45),7.6,6.6,color);
      limb(elbow,hand,4.6,3.3,skin);
      if(side===-1)limb(blend(elbow,hand,.74),blend(elbow,hand,.84),4.4,4.4,ink);
      limb(hand,[hand[0],hand[1]+3,hand[2]+3],4,3.5,skin);
    }
    leg(sides[0]);leg(sides[1]);arm(sides[0]);
    limb([0,0,hip],[0,2,hip+8],woman?17:man?15:16,14,kit);
    limb([0,2,hip+12],[0,lean,hip+41],woman?11:man?15:13,shoulders,color);
    limb([0,lean,hip+44],[0,lean+3,hip+57],6.5,6,skin);
    if(cos>0){
      const low=[0,-10,hip+20],high=[0,lean-13,hip+42];
      for(const s of [-1,1])limb([s*10,lean-6,hip+48],[s*8,-7,hip+25],3,2,kit);
      limb(low,high,9,11,kit);limb(blend(low,high,.15),blend(low,high,.72),6,7,color);
      limb([-5,-8,hip+28],[5,-8,hip+28],1.6,1.6,'#efffff');
    }else{
      for(const s of [-1,1])limb([s*11,lean+9,hip+47],[s*9,lean+11,hip+28],3.8,3,kit);
      limb([-9,lean+13,hip+36],[9,lean+13,hip+36],1.4,1.4,'#e1e8e7');
    }
    arm(sides[1]);
    const head=[0,lean+5,hip+65];
    limb([0,lean+7,hip+59],head,8.5,10,skin);
    limb([0,lean+1,hip+65],[0,lean+4,hip+70],10,10,hair);
    if(cos<0)limb([-8,lean+13,hip+65],[8,lean+13,hip+65],2.7,2.7,ink);
    limb([-9,lean+5,hip+69],[9,lean+5,hip+69],3.4,3.4,hat);
    if(i!==2){
      limb([0,lean+4,hip+71],[0,lean+6,hip+73],10.7,8,hat);
      limb([0,lean+10,hip+70],[0,lean+21,hip+70],4,2.2,hat);
    }
    if(woman){
      const tie=[0,lean-5,hip+68],mid=[6*Math.sin(phase),lean-18,hip+62];
      limb(tie,mid,4,5,hair);
      limb(mid,[10*Math.sin(phase-.5),lean-26,hip+46+5*Math.sin(phase*2)],5,1.8,hair);
      dot(...pt(tie),3,color);
    }
    g.restore();
  }
  g.restore();
}

// Composite the numbers separately so a nearer runner never paints over one.
export function drawNumbers(g,rows,colors,identities){
  g.save();
  const compact=rows[0]?.spacing===18;
  g.font=compact?'bold 10px system-ui':'bold 12px system-ui';
  g.textAlign='center';
  g.lineCap='round';
  for(const {x,y,ids,spacing} of rows){
    const left=x-(ids.length-1)*spacing/2;
    if(ids.length>1){
      g.strokeStyle='#0a1d21ee';
      g.lineWidth=compact?18:25;
      g.beginPath();g.moveTo(left,y);g.lineTo(2*x-left,y);g.stroke();
    }
    ids.forEach((i,k)=>{
      const cx=left+k*spacing;
      g.beginPath();g.arc(cx,y,compact?7.5:10.5,0,Math.PI*2);
      g.fillStyle=colors[i];g.fill();
      g.lineWidth=2;g.strokeStyle='#102127';g.stroke();
      g.fillStyle='#071914';g.fillText((identities?.[i]??i)+1,cx,y+(compact?3.5:4));
    });
  }
  g.restore();
}

// Common finish anchor for every completed number, pinned to the GPX end.
export function finishFlag(g,x,y,detail){
  const unit=detail?6:3,top=y-10*unit;
  g.save();
  g.lineCap='round';
  g.beginPath();g.moveTo(x,y);g.lineTo(x,top);
  g.lineWidth=5;g.strokeStyle='#102127';g.stroke();
  g.lineWidth=2;g.strokeStyle='#f5f8ee';g.stroke();
  g.fillStyle='#102127';g.fillRect(x-1,top-1,6*unit+2,4*unit+2);
  g.fillStyle='#f5f8ee';
  for(let j=0;j<4;j++)for(let i=j%2;i<6;i+=2)
    g.fillRect(x+i*unit,top+j*unit,unit,unit);
  g.restore();
}
