// Skogsrå plays in real time regardless of map speed. Load only by request.
export function forestMusic(play){
  const button=document.createElement('button'),level=document.createElement('input');
  button.type='button';button.title='Skogsrå · musik under uppspelningen';
  const label=document.createElement('label');
  label.textContent='Skogsrå · volym ';
  label.style.cssText='display:flex;align-items:center;gap:6px;font-size:13px';
  level.type='range';level.min='0';level.max='100';level.value='35';
  level.setAttribute('aria-label','Musikvolym för Skogsrå');
  level.style.cssText='width:100px;margin:0';
  label.append(level);
  play.parentElement.insertBefore(button,document.getElementById('moreOptions')?play.parentElement.lastElementChild:null);
  (document.querySelector('#moreOptions > div')||play.parentElement).append(label);
  let audio,context,gain,enabled=false,running=false,version=0;
  function paint(message){
    button.textContent=message||(enabled?'♫ Musik på':'♫ Musik av');
    button.setAttribute('aria-pressed',String(enabled));
    button.style.color=enabled?'#13261d':'';
    button.style.background=enabled?'#c1fa72':'';
  }
  function volume(){
    const value=Number(level.value)/100;
    if(gain)gain.gain.setTargetAtTime(value,context.currentTime,.025);
    else if(audio)audio.volume=value;
  }
  function unlock(){
    if(!audio){
      audio=new Audio('/uka-pain-splits/terrain/skogsra.mp3');
      audio.loop=true;
      // Use a gain node so the slider also works on iOS.
      try{
        const AudioEngine=window.AudioContext||window.webkitAudioContext;
        context=new AudioEngine();
        gain=context.createGain();
        gain.connect(context.destination);
        context.createMediaElementSource(audio).connect(gain);
      }catch{context?.close().catch(()=>{});context=gain=null}
      volume();
    }
    return context?.resume();
  }
  function sync(){
    const token=++version;
    if(!enabled||!running||document.hidden){audio?.pause();return}
    const fail=()=>{
      if(version!==token)return;
      enabled=false;audio?.pause();paint('♫ Försök igen');
      if(audio?.error)audio.load();
    };
    try{
      const ready=unlock();
      paint('♫ Laddar');
      Promise.all([ready,audio.play()]).then(()=>{if(version===token)paint()},fail);
    }catch{fail()}
  }
  button.onclick=()=>{
    enabled=!enabled;paint();sync();
  };
  level.oninput=volume;
  paint();
  function dispose(){
    ++version;audio?.pause();
    if(audio){audio.removeAttribute('src');audio.load()}
    context?.close().catch(()=>{});
    audio=context=gain=null;
  }
  window.addEventListener('pagehide',dispose);
  window.frameElement?.closest('dialog')?.addEventListener('close',dispose,{once:true});
  return (active,rewind=false)=>{
    running=active;
    if(rewind&&audio)audio.currentTime=0;
    sync();if(!active&&enabled)paint();
  };
}
