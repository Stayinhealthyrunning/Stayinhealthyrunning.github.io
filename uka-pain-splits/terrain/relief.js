// Each basemap is a north-up geographic raster. Fit it in exactly the GPX projection.
const metadata = fetch('./relief/maps.json').then(r => r.ok ? r.json() : Promise.reject());
const cache = new Map();

export function loadRelief(race) {
  if (!cache.has(race)) cache.set(race, metadata.then(async maps => {
    const map = maps[race];
    const photo = new Image();
    photo.src = './relief/' + map.file;
    const angle = new Image();
    angle.src = "./relief/"+map.oblique;
    const reference = map.landcover ? new Image() : null;
    if (reference) reference.src = './relief/' + map.landcover;
    const [response] = await Promise.all([fetch('./relief/' + map.mesh), photo.decode(), angle.decode(), reference?.decode()]);
    if (!response.ok) throw Error('Höjdraster saknas');
    const height = new Int16Array(await response.arrayBuffer());
    if (height.length !== map.x_pixels.length * map.y_pixels.length) throw Error('Ofullständigt höjdraster');
    return {map, photo, angle, height, reference};
  }).catch(error => { cache.delete(race); throw error; }));
  return cache.get(race);
}

// Orthographic oblique projection with metre-for-metre vertical scale.
export function drawRelief(g, terrain, project, segments, oblique, classesOnly, summerImage) {
  const {map, photo, height} = terrain;
  const [w,s,e,n] = map.bounds;
  const [left,top] = project([w,n]), [right,bottom] = project([e,s]);
  if (!oblique || classesOnly || summerImage) {
    g.imageSmoothingEnabled = !classesOnly;
    g.drawImage(summerImage || (classesOnly ? terrain.reference : photo),left,top,right-left,bottom-top);
    return project;
  }
  const xs = map.x_pixels, ys = map.y_pixels, cols = xs.length;
  const scale = (bottom-top)/((n-s)*111195);
  const at = (i,j) => height[j*cols+i];
  function bracket(axis,value) {
    let lo=0, hi=axis.length-1;
    while (hi-lo>1) {
      const mid=(lo+hi)>>1;
      if (axis[mid]<=value) lo=mid; else hi=mid;
    }
    return [lo,Math.max(0,Math.min(1,(value-axis[lo])/(axis[hi]-axis[lo])))];
  }
  function sample([lon,lat]) {
    const [i,u]=bracket(xs,(lon-w)/(e-w)*map.width-.5);
    const [j,v]=bracket(ys,(n-lat)/(n-s)*map.height-.5);
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
  }
  const centre = segments[0][Math.floor(segments[0].length/2)];
  const base = sample(centre), midY=g.canvas.clientHeight/2;
  function tilt(y,z) {return midY+(y-midY)*.63-(z-base)*scale*.78;}
  const perRow = (bottom-top)/map.height;
  const originY = midY + .63*(top-midY) + .78*base*scale;
  g.drawImage(terrain.angle,left,originY+map.offset*perRow,right-left,terrain.angle.height*perRow);
  return point => {const [x,y]=project(point);return [x,tilt(y,sample(point))];};
}
