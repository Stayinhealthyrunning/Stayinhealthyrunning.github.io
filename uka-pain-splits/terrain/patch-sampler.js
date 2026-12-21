import {patchData} from './patch-data.js';

// One worker per replay. Keep the same implementation available synchronously
// for older browsers and when worker construction or loading is restricted.
export function makeSampler(config,background,shared){
  let worker,sequence=0,local;
  const pending=new Map();
  function fallback(){
    worker?.terminate();
    worker=null;
    for(const {retry} of pending.values())retry();
    pending.clear();
  }
  if(background&&typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&
      typeof createImageBitmap==='function'){
    try{
      worker=new Worker(new URL('./patch-worker.js',import.meta.url),{type:'module'});
      worker.onerror=worker.onmessageerror=fallback;
      worker.onmessage=({data:{id,value,error}})=>{
        const job=pending.get(id);
        if(!job)return;
        if(error&&job.method==='mosaic'){fallback();return}
        pending.delete(id);
        clearTimeout(job.timer);
        if(error)job.reject(Error(error));else job.resolve(value);
      };
      worker.postMessage({config});
    }catch{fallback()}
  }
  function call(method,args){
    const run=()=> (local??=patchData(config,shared)).then(engine=>engine[method](args));
    if(!worker)return run();
    return new Promise((resolve,reject)=>{
      const id=++sequence,timer=setTimeout(fallback,30000);
      pending.set(id,{method,resolve,reject,timer,retry(){clearTimeout(timer);resolve(run())}});
      try{worker.postMessage({id,method,args})}catch{fallback()}
    });
  }
  return {overview:()=>call('overview'),grid:args=>call('grid',args),mosaic:args=>call('mosaic',args)};
}
