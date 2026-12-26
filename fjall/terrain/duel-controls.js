// Display settings never change elapsed time, timing samples or race order.
export const defaultSize=40;
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const degrees=a=>((a+180)%360+360)%360-180;

export function attachControls(canvas,change,mobile=false){
  const step=1.25,initialZoom=mobile?1/step:1;
  const el=id=>document.getElementById(id);
  const controls={zoom:initialZoom,bearing:null,tilt:null,size:defaultSize/100,numbers:true};
  const ranges=['magnification','rotation','inclination','figureSize'];
  const units=['%','°','°','%'];
  const inputs=ranges.map(el),outputs=ranges.map(id=>el(id+'Out'));
  const [zoom,rotation,tilt,size]=inputs;
  let measuredBearing=0,measuredTilt=54;
  const pointers=new Map();
  function sync(){
    zoom.value=Math.round(controls.zoom*100);
    rotation.value=Math.round(controls.bearing??0);
    tilt.value=Math.round(controls.tilt??54);
    size.value=Math.round(controls.size*100);
    inputs.forEach((input,i)=>{
      const auto=(i===1&&controls.bearing===null)||(i===2&&controls.tilt===null);
      outputs[i].value=auto?'Auto':i===3&&+input.value===0?'Av':input.value+units[i];
      input.setAttribute('aria-valuetext',outputs[i].value);
    });
    el('zoomLess').disabled=controls.zoom<=.5;
    el('zoomMore').disabled=controls.zoom>=3;
    el('northUp').setAttribute('aria-pressed',String(controls.bearing===0));
  }
  function update(key,value){
    controls[key]=value;
    sync();change(key);
  }
  const magnify=v=>update('zoom',clamp(Math.round(v*100)/100,.5,3));
  zoom.oninput=()=>magnify(+zoom.value/100);
  tilt.oninput=()=>update('tilt',+tilt.value);
  rotation.oninput=()=>update('bearing',+rotation.value);
  size.oninput=()=>update('size',+size.value/100);
  el('showNumbers').onchange=e=>update('numbers',e.target.checked);
  el('zoomLess').onclick=()=>magnify(controls.zoom/step);
  el('zoomMore').onclick=()=>magnify(controls.zoom*step);
  el('northUp').onclick=()=>update('bearing',controls.bearing===0?null:0);
  el('resetCamera').onclick=()=>{
    controls.zoom=initialZoom;controls.bearing=null;controls.tilt=null;
    pointers.clear();sync();change('reset');
  };
  // Explicit gesture mode leaves ordinary page scrolling available on touch screens.
  const gesture=el('gestures');
  gesture.onchange=()=>{
    pointers.clear();
    canvas.classList.toggle('steer',gesture.checked);
  };
  const distance=()=>{
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  canvas.addEventListener('pointerdown',e=>{
    if(!gesture.checked||e.button!==0||pointers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  });
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const d=pointers.size===2?distance():0;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(pointers.size===2){
      if(d>5)magnify(controls.zoom*distance()/d);
      return;
    }
    if(el('camera').value==='map')return;
    if(dx)controls.bearing=degrees((controls.bearing??measuredBearing)+dx*.45);
    if(dy)controls.tilt=clamp((controls.tilt??measuredTilt)-dy*.25,0,70);
    sync();change('gesture');
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(name,e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{
    if(!gesture.checked||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    magnify(controls.zoom*(e.deltaY<0?1.12:1/1.12));
  },{passive:false});
  controls.observe=(angle,pitch)=>{
    measuredBearing=angle;measuredTilt=pitch;
  };
  controls.mode=()=>{
    const flat=el('camera').value==='map';
    rotation.disabled=tilt.disabled=el('northUp').disabled=flat;
    el('flatHelp').hidden=!flat;
  };
  el('showNumbers').checked=controls.numbers;
  gesture.onchange();
  controls.mode();sync();
  return controls;
}

// Keep manual choices on the source row even if it is later selected in
// another order. No names, biometrics, or local storage are involved.
export function figurePicker(container,redraw){
  const selected=new WeakMap();
  return (rows,labels,colors)=>{
    const models=rows.map(row=>selected.get(row)??row.figure??'neutral');
    container.replaceChildren();
    rows.forEach((row,i)=>{
      const label=document.createElement('label');
      const dot=document.createElement('i');
      dot.style.backgroundColor=colors[i];
      const input=document.createElement('select');
      for(const [text,value] of [['Neutral','neutral'],['Kvinna','woman'],['Man','man']])
        input.add(new Option(text,value));
      input.value=models[i];
      input.onchange=()=>{
        selected.set(row,input.value);models[i]=input.value;redraw();
      };
      label.append(dot,labels?.[i]||'Löpare '+(i+1),input);
      container.append(label);
    });
    return models;
  };
}
