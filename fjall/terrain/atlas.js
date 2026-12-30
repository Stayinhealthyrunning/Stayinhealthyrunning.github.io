export async function binary(url,n){
 if(n===1)return fetch(url);
 const parts=await Promise.all(Array.from({length:n},async(_,i)=>{
 const r=await fetch(url+'.'+String(i).padStart(2,'0'));if(!r.ok)throw Error('Datalager saknas');
 return r.arrayBuffer()}));
 return new Response(new Blob(parts))
}
const cache=new Map();
async function asset(url,json=false){
 if(!cache.has(url)){
  const request=fetch(url).then(r=>{if(!r.ok)throw Error('Kartan kunde inte läsas');return json?r.json():r.blob()}).catch(err=>{if(cache.get(url)===request)cache.delete(url);throw err});
  cache.set(url,request);
 }
 const entry=cache.get(url);cache.delete(url);cache.set(url,entry);
 if(cache.size>10)cache.delete(cache.keys().next().value);
 return entry;
}
export async function tile(url){
 const [,base,path]=url.match(/^(detail\/[^/]+\/)([^?]+)/);
 const index=await asset(base+'atlas.json',true);
 const [pack,start,n]=index[path];
 const blob=await asset(base+pack+'.bin');
 return blob.slice(start,start+n,'image/webp')
}
