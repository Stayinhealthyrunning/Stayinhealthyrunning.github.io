import {binary} from './atlas.js';
import {readMountain,restoreDelta} from './mountain-pack.js';
// Height-only adapter for the existing v68 photographic terrain renderer.
// Native data from the verified full-route artifact. No texture, tree, road,
// ski, water, building, camera or runner assets are replaced.
import {sweref} from './native-height.js';
const TILE=256,SIDE=257,EDGE=180,JOIN=40;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const key=(x,y)=>x+','+y;
function owner(x,y){return [Math.floor(Math.floor(x-.5)/TILE)*TILE,Math.floor(Math.floor(y-.5)/TILE)*TILE]}
function bytes(s){return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
function i16(raw){const v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),a=new Int16Array(raw.byteLength/2);for(let i=0;i<a.length;i++)a[i]=v.getInt16(i*2,true);return a}
export async function decodeNativeTile(encoded){
  let a;
  if(encoded instanceof Uint8Array)a=await restoreDelta(encoded);
  else{
    const raw=new Uint8Array(await new Response(new Blob([bytes(encoded)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    if(raw.byteLength!==SIDE*SIDE*2)throw Error('Fel storlek på nativ höjdruta');
    a=i16(raw);
  }
  for(let y=0;y<SIDE;y++)for(let x=1;x<SIDE;x++)a[y*SIDE+x]+=a[y*SIDE+x-1];
  return a;
}
export function createV68Sampler(m){
  if(m.nativeResolution!==1||m.overviewResolution!==20||m.verticalDatum!=='RH2000'||m.tileSize!==TILE||m.tileSamples!==SIDE||m.crs!=='EPSG:3006')throw Error('Fel format för höjdregistrering');
  const [w,s,e,n]=m.bounds;
  const z=i16(m.overview instanceof Uint8Array?m.overview:bytes(m.overview));
  if(z.length!==m.ow*m.oh||m.ow*20!==e-w||m.oh*20!==n-s)throw Error('Fel översiktsraster');
  const known=new Set(Object.keys(m.tiles)),cache=new Map();
  function overview(x,y){
    const u=Math.max(0,Math.min(m.ow-1,(x-w)/20-.5)),v=Math.max(0,Math.min(m.oh-1,(n-y)/20-.5));
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=Math.min(i+1,m.ow-1),l=Math.min(j+1,m.oh-1);
    return (z[j*m.ow+i]*(1-a)*(1-b)+z[j*m.ow+k]*a*(1-b)+z[l*m.ow+i]*(1-a)*b+z[l*m.ow+k]*a*b)/10;
  }
  async function get(id){
    if(cache.has(id)){const p=cache.get(id);cache.delete(id);cache.set(id,p);return p}
    const p=decodeNativeTile(m.tiles[id]);cache.set(id,p);
    try{return await p}catch(e){cache.delete(id);throw e}
  }
  function boundary(x,y,tx,ty){
    // Fade only at a missing neighbour, never at shared native tile seams.
    let d=JOIN;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      if(!i&&!j||known.has(key(tx+i*TILE,ty+j*TILE)))continue;
      const left=tx+i*TILE+.5,bottom=ty+j*TILE+.5;
      const dx=Math.max(left-x,0,x-left-TILE),dy=Math.max(bottom-y,0,y-bottom-TILE);
      d=Math.min(d,Math.hypot(dx,dy));
    }
    return smooth(d/JOIN);
  }
  function localHeight(a,x,y,tx,ty){
    const u=x-tx-.5,v=y-ty-.5,i=Math.max(0,Math.min(255,Math.floor(u))),j=Math.max(0,Math.min(255,Math.floor(v)));
    const p=clamp(u-i),q=clamp(v-j),row=256-j;
    return (a[row*SIDE+i]*(1-p)*(1-q)+a[row*SIDE+i+1]*p*(1-q)+a[(row-1)*SIDE+i]*(1-p)*q+a[(row-1)*SIDE+i+1]*p*q)/10;
  }
  async function sampleXY(xy,old,{overviewOnly=false}={}){
    if(xy.length!==old.length)throw Error('Fel antal registrerade höjdprover');
    const needed=new Set();
    if(!overviewOnly)for(const [x,y] of xy){const id=key(...owner(x,y));if(x>=w&&x<=e&&y>=s&&y<=n&&known.has(id))needed.add(id)}
    const local=new Map(),ids=[...needed];
    for(let i=0;i<ids.length;i+=6)await Promise.all(ids.slice(i,i+6).map(async id=>local.set(id,await get(id))));
    while(cache.size>72)cache.delete(cache.keys().next().value);
    let native=0,coarse=0,legacy=0;
    const height=Float32Array.from(xy,([x,y],i)=>{
      if(x<w||x>e||y<s||y>n){legacy++;return old[i]}
      const border=smooth(Math.min(x-w,e-x,y-s,n-y)/EDGE);
      let h=overview(x,y);const [tx,ty]=owner(x,y),tile=local.get(key(tx,ty));
      const a=tile?boundary(x,y,tx,ty):0;
      if(a>0&&border>0){h=h*(1-a)+localHeight(tile,x,y,tx,ty)*a;native++}
      if(a<1&&border>0)coarse++;
      if(border<1)legacy++;
      return old[i]*(1-border)+h*border;
    });
    let label=native?'Lantmäteriet 1 m vid banan':coarse?'Lantmäteriet 1 m källa, 20 m översikt':'Tidigare höjdunderlag';
    if(native&&coarse)label+=' · 20 m översikt';
    if(legacy&&(native||coarse))label+=' · tidigare höjd i ytterkant';
    return {height,native,coarse,legacy,label};
  }
  return {sampleXY,sample:(points,old,opts)=>sampleXY(points.map(p=>sweref(p[0],p[1])),old,opts)};
}
// Keep the verified pilot heights in the byte-checked shared
// bundle per region. Bind both the selector and package to the source GPX.
// UKA PAIN uses the regional relief layer for all four routes.
const mountainRoutes={"idre-renens-stig-2021": ["idre", "157600a4e7adc199b8ad0600be7f589b472410eef1d9c5b5690feed6d28c83a3"], "idre-renens-stig-2024": ["idre", "6537cf027e9d732a60ef931e60b575fb90ff9c765c868bcf88bee01dd940da29"], "salen-2024": ["salen", "ec989eea9258a8aede5da0281e3316cd54f8a3ff0db5de3e386097ff668affc6"], "salen-2026-race-day-21": ["salen", "93818267f4f7cd2422a828c87e72a7c4cce0ea1951cd750da170a8e00ce6c394"], "salen-2026-race-day-42": ["salen", "8c69242e23d4074cd40aa7b60dd02f9b0396a8f52e4b782a919add6889298e8f"], "are-2022": ["are", "9dfd74be04e1d688b6a2861608f25b5739fa88db00c1c52452da76dcfa5c7af5"], "are-2023": ["are", "91c9ca1b42b7f89905eecf1f73501c14cef646b12490022ad3fc4acc56ff161d"], "fjallmaraton-arefjallen-27-2026": ["are", "281834aa451bf047a265312f9d4be44425fd205c3a76a342dbe9da8f4795575a"], "fjallmaraton-arefjallen-45-2026": ["are", "affcf386848cc0f37b73f500a90f8dd64629336f2e1e86dee976292d8d18d802"], "fjallmaraton-arefjallen-100-2026": ["are", "1a0620bc1ba34db8a99820d47eed6189e207a75513a68e3cfa1a3744b79ce2e4"]};
// The Idre 2026 courses use the existing regional package. Verify the
// exact package sampled for these profiles as well as each source GPX.
const idre2026={"idre-2026-45":["idre","3f38d4228a31b5fac48b4c608f0ec26abaf8ed8d5dddd9a286645460f74f9739"],"idre-2026-28":["idre","62ac757a9df8262066afe55cd9676ee6fc5da415a2214eda545523cdc88f8053"],"idre-2026-18":["idre","e06738f13ddf599d60ac89631e6fa7f147ac41265efcc43519dc0afe89603f0d"]};
export async function loadV68Elevation(route){
  const entry=idre2026[route.id]??mountainRoutes[route.id];
  if(Array.isArray(entry)){
    const [area,hash]=entry;
    if(area!==route.race||hash!==route.sha256)return null;
    const res=await binary('detail/native-height/'+area+'/mountain.bin',area==='are'?4:1);
    if(!res.ok)return null;
    const bytes=await res.arrayBuffer();
    const m=await readMountain(bytes);
    if(idre2026[route.id]){
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!=='c9062cb01e0971eee89c509460ad9e6cbfe839596ccf2b33212bd8f0f79bcfa0')throw Error('Fel höjdpaket för Idre 2026');
    }else if(m.routes?.[route.id]!==hash)throw Error('Fel banversion för enmeterspaketet');
    return createV68Sampler(m);
  }
  return null;
}
