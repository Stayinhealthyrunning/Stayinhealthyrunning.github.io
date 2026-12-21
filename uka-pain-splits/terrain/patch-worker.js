import {patchData} from './patch-data.js';

let engine;
self.onmessage=async({data:{config,id,method,args}})=>{
  if(config){engine=patchData(config);return}
  try{
    const value=await (await engine)[method](args);
    const buffers=[value?.height?.buffer,value?.trees?.data?.buffer,value?.photo?.rgba?.buffer];
    self.postMessage({id,value},buffers.filter(Boolean));
  }catch(error){
    self.postMessage({id,error:error.message});
  }
};
