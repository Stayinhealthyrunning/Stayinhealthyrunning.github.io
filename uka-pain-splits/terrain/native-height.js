// Native Lantmäteriet 1 m terrain tile reader. Horizontal SWEREF99 TM,
// RH2000 heights, 0.1 m vertical storage quantization. No silent source mix.
export function sweref(lon,lat){
  const a=6378137, f=1/298.257222101, e2=f*(2-f), ep2=e2/(1-e2), k=.9996;
  const rad=Math.PI/180,p=lat*rad,l=(lon-15)*rad;
  const sin=Math.sin(p),cos=Math.cos(p),tan=Math.tan(p);
  const N=a/Math.sqrt(1-e2*sin*sin),T=tan*tan,C=ep2*cos*cos,A=l*cos;
  const M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*p)-35*e2**3/3072*Math.sin(6*p));
  return [500000+k*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120),
    k*(M+N*tan*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720))];
}
export function decodeHeight(bytes,size){
  if(bytes.byteLength!==size*size*2)throw Error('Fel storlek på höjdruta');
  const view=new DataView(bytes),out=new Float32Array(size*size);
  for(let y=0;y<size;y++){let h=0;for(let x=0;x<size;x++){const i=y*size+x;h+=view.getInt16(i*2,true);out[i]=h/10}}
  return out;
}
export async function loadNativeHeight(race,base='detail/native-height/'){
  const url=base+race+'/',res=await fetch(url+'index.json');
  if(!res.ok)throw Error('Enmeterspaket saknas');
  const m=await res.json(),size=m.tile_m;
  if(m.native_resolution_m!==1||m.crs!=='EPSG:3006'||m.vertical_datum!=='RH2000'||size!==2000||m.encoding!=='row-delta-int16-le-gzip-decimeter')throw Error('Fel höjdformat');
  const cache=new Map();
  function key(x,y){return '3006-'+Math.floor(x/size)*size+'-'+Math.floor(y/size)*size+'-'+size}
  async function load(id){
    if(cache.has(id)){const value=cache.get(id);cache.delete(id);cache.set(id,value);return value}
    const item=m.tiles[id];if(!item||item.id!==id||item.native_resolution_m!==1)throw Error('Enmeterstäckning saknas: '+id);
    const promise=(async()=>{const r=await fetch(url+item.file);if(!r.ok)throw Error('Höjdruta saknas');const compressed=await r.arrayBuffer();
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',compressed)),x=>x.toString(16).padStart(2,'0')).join('');
      if(hash!==item.sha256)throw Error('Fel höjdrutehash');
      const raw=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      return {data:decodeHeight(raw,size),bounds:item.bounds};
    })();
    cache.set(id,promise);try{return await promise}catch(e){cache.delete(id);throw e}
  }
  async function window(points){
    const xy=points.map(([lon,lat])=>sweref(lon,lat));
    const needed=new Set();
    function neighbours(x,y){const i=Math.floor(x-.5),j=Math.floor(y-.5);return [[i+.5,j+.5],[i+1.5,j+.5],[i+.5,j+1.5],[i+1.5,j+1.5]]}
    for(const [x,y] of xy)for(const p of neighbours(x,y))needed.add(key(...p));
    if(needed.size>16)throw Error('För stort enmetersfönster');
    const local=new Map();
    const ids=[...needed];
    for(let i=0;i<ids.length;i+=4)await Promise.all(ids.slice(i,i+4).map(async id=>local.set(id,await load(id))));
    while(cache.size>12)cache.delete(cache.keys().next().value);
    function at(x,y){const tile=local.get(key(x,y)),[w,s,e,n]=tile.bounds;return tile.data[Math.floor(n-y)*size+Math.floor(x-w)]}
    return Float32Array.from(xy,([x,y])=>{const [a,b,c,d]=neighbours(x,y),u=x-a[0],v=y-a[1];return at(...a)*(1-u)*(1-v)+at(...b)*u*(1-v)+at(...c)*(1-u)*v+at(...d)*u*v});
  }
  return {window,manifest:m};
}
