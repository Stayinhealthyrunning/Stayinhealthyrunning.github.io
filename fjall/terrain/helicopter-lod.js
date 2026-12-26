// Camera footprint, not runner-gap alone, determines detail retention.
export const MAX_RADIUS=4;
export function flightRadius(w,h,scale,tileMetres,previous=0){
  if(![w,h,scale,tileMetres].every(v=>Number.isFinite(v)&&v>0))return 0;
  const span=.55*Math.hypot(w,h)/scale;
  const r=Math.max(1,Math.ceil(span/(tileMetres*.94)));
  if(r>MAX_RADIUS)return 0;
  // Delay a shrink; never delay expansion beyond safe coverage.
  if(previous>r&&previous<=MAX_RADIUS&&span>(previous-1)*tileMetres*.78)return previous;
  return r;
}
export function fitsDetail(patch,center,w,h,scale){
  if(!patch?.map?.bounds||!(scale>0))return false;
  const {bounds:[west,south,east,north],width,height}=patch.map;
  const dx=Math.min(center[0]-west,east-center[0])-(east-west)/(2*width);
  const dy=Math.min(center[1]-south,north-center[1])-(north-south)/(2*height);
  const margin=111195*Math.min(dx*Math.cos(center[1]*Math.PI/180),dy);
  return margin>.55*Math.hypot(w,h)/scale;
}
export function textureFactor(side,original,radius,compact=false){
  if(radius===1)return original;
  const budget=compact?2048:3072;
  if(side>budget)throw Error('Detaljfönstret överskrider texturbudget');
  return Math.max(1,Math.min(original,Math.floor(budget/side)));
}
export const hiddenCrownWidth=.65;
export function crownOpacity(width){
  const t=Math.max(0,Math.min(1,(width-hiddenCrownWidth)/1.35));
  return t*t*(3-2*t);
}
