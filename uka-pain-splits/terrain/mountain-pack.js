// Lossless representation of v68's signed decimetre differences.
// Two bitplanes contain zigzag codes 0..2. Code 3 reads a byte, 255 a uint16.
const cells=257*257, plane=Math.ceil(cells/8);
async function gunzip(bytes){
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
export async function restoreDelta(bytes){
  const src=await gunzip(bytes), view=new DataView(src.buffer);
  let next=plane*2;
  for(let i=0;i<cells;i++){
    const j=i>>3, bit=128>>(i&7);
    if((src[j]&bit)&&(src[plane+j]&bit)) next++;
  }
  let pos=plane*2, extra=next;
  const out=new Int16Array(cells);
  for(let i=0;i<cells;i++){
    const j=i>>3,shift=7-(i&7);
    let code=((src[j]>>shift&1)<<1)|(src[plane+j]>>shift&1);
    if(code===3)code=src[pos++];
    if(code===255){code=view.getUint16(extra,true);extra+=2}
    out[i]=((code>>>1)^-(code&1))+(i>=257?out[i-257]:0);
  }
  if(pos!==next||extra!==src.length)throw Error('Fel längd på höjddata');
  return out;
}
export async function readMountain(buffer){
  const end=4+new DataView(buffer).getUint32(0,true);
  const m=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,end-4)));
  if(m.format!=='v68-z2')throw Error('Fel höjdformat');
  m.overview=await gunzip(new Uint8Array(buffer,end,m.overviewBytes));
  m.tiles={};
  for(const [id,[offset,n]] of Object.entries(m.offsets))
    m.tiles[id]=new Uint8Array(buffer,end+offset,n);
  return m;
}
