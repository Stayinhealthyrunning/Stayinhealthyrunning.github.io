// Conservative block culling: never discard a potentially visible crown.
// A block preserves the original tree order; no tree thinning or LOD changes.
export function buildTreeBlocks(trees, blockSize=128) {
  const packed=trees.data, blocks=[];
  for(let start=0;start<trees.length;start+=blockSize){
    const end=Math.min(start+blockSize,trees.length);
    let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
    for(let i=start;i<end;i++){
      const row=packed||trees[i], j=packed?4*i:0;
      const lon=row[j],lat=row[j+1];
      west=Math.min(west,lon);east=Math.max(east,lon);
      south=Math.min(south,lat);north=Math.max(north,lat);
    }
    blocks.push({start,end,west,east,south,north});
  }
  return blocks;
}

export function* candidateTreeRanges(blocks, center, w, scale, k, c, s) {
  // The actual orthographic projection's X is independent of elevation.
  // Choose corners by coefficient sign, preserving the projection expression.
  const x=(lon,lat)=>w/2+scale*((lon-center[0])*111195*k*c-(center[1]-lat)*111195*s);
  const a=k*c,b=s;
  for(const block of blocks){
    const low=x(a>=0?block.west:block.east,b>=0?block.south:block.north);
    const high=x(a>=0?block.east:block.west,b>=0?block.north:block.south);
    // One pixel of conservative slack for floating point and sprite margins.
    if(high < -26 || low >= w+26) continue;
    yield block;
  }
}
