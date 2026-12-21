import {createRouteTrace} from './route-trace.js';
import {paintSoftware} from './software-crowns.js';
import {candidateTreeRanges} from './tree-culling.js';
// Render the same elevation grid and geographic texture as the north-up map.
export function createOrbit(layer=null) {
  const surface = document.createElement('canvas');
  // The duel overlays its antialiased route, athletes and vegetation separately.
  // Terrain is a continuous textured mesh, so skip multisampling there.
  const options = {alpha:true, antialias:!layer};
  const gl2 = surface.getContext('webgl2', options);
  const gl = gl2 || surface.getContext('webgl', options);
  let terrainProgram,vertices, indices, texture;
  let software, pixels;
  const scratch={};
  if (gl) {
  if(layer){
    surface.setAttribute('aria-hidden','true');
    surface.className='ground';
    layer.append(surface);
  }
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  const vertex = 'attribute vec2 pixel; attribute vec2 uv; varying vec2 tex; attribute float depth; void main(){gl_Position=vec4(pixel,depth,1.);tex=uv;}';
  const fragment = 'precision mediump float; varying vec2 tex; uniform sampler2D photo; void main(){gl_FragColor=texture2D(photo,tex);}';
  attach(gl.VERTEX_SHADER, gl2 ? '#version 300 es\n'+vertex.replaceAll('attribute','in').replace('varying','out') : vertex);
  attach(gl.FRAGMENT_SHADER, gl2 ? '#version 300 es\n'+fragment.replace('varying','in').replace('void main()', 'out vec4 color; void main()').replace('gl_FragColor','color').replace('texture2D','texture') : fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  terrainProgram=program;gl.useProgram(program);
  vertices = gl.createBuffer(); indices = gl.createBuffer(); texture = gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  for (const [name,size,offset] of [['pixel',2,0],['depth',1,8],['uv',2,12]]) {
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,20,offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  configure(texture);
  gl.enable(gl.DEPTH_TEST);
  } else {
    software = surface.getContext('2d');
  }
  function configure(target){
    gl.bindTexture(gl.TEXTURE_2D,target);
    for (const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    for (const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  }
  // Dedicated VAO, one quad per visible crown in the original depth order.
  let batch,disabled=false;
  function paintCrowns(trees,atlas,scale,opacity,w,h){
    if(!layer||disabled||trees.length<1500)return false;
    if(!gl&&scratch.direct&&scratch.image.width===w&&scratch.image.height===h&&atlas.width===1280&&atlas.height===1024){
      paintSoftware(scratch,trees,atlas,scale,opacity);
      scratch.overlay.putImageData(scratch.image,0,0);
      return true;
    }
    if(!gl2)return false;
    if(!batch){
      if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<atlas.width)return false;
      const prog=gl.createProgram();
      for(const [type,src] of [[gl.VERTEX_SHADER,`#version 300 es
        layout(location=0) in vec4 rect;
        layout(location=1) in float fade;
        uniform vec2 viewport;
        out vec2 uv;
        out float alpha;
        void main(){
          vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);
          vec2 pos=rect.xy+(q-vec2(.5,1.))*vec2(rect.z,rect.z*1.4);
          gl_Position=vec4((pos/viewport*2.-1.)*vec2(1.,-1.),0.,1.);
          vec2 cell=vec2(mod(rect.w,5.),floor(rect.w/5.));
          uv=(cell+q)/vec2(5.,4.);
          alpha=fade;
        }`],[gl.FRAGMENT_SHADER,`#version 300 es
        precision highp float;
        in vec2 uv;
        in float alpha;
        uniform sampler2D crowns;
        out vec4 color;
        void main(){color=texture(crowns,uv)*alpha;}`]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,src);gl.compileShader(shader);
        gl.attachShader(prog,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){
        gl.deleteProgram(prog);disabled=true;return false;
      }
      const vao=gl.createVertexArray(),buf=gl.createBuffer(),tex=gl.createTexture();
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      for(const i of [0,1]){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i?1:4,gl.FLOAT,false,20,i*16);
      }
      // Index four corners per crown. Keep the original strip winding,
      // order and shading without dispatching thousands of tiny instances.
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      configure(tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,6);
      batch={prog,vao,buf,tex,viewport:gl.getUniformLocation(prog,'viewport')};
    }
    const {prog,vao,buf,tex,viewport}=batch;
    gl.bindVertexArray(vao);
    if(!batch.data||batch.data.length<trees.length*20){
      const capacity=Math.ceil(trees.length/8192)*8192;
      batch.data=new Float32Array(capacity*20);
      const faces=new Uint32Array(capacity*6);
      for(let k=0,v=0;k<faces.length;v+=4){
        faces[k++]=v;faces[k++]=v+1;faces[k++]=v+2;
        faces[k++]=v+2;faces[k++]=v+1;faces[k++]=v+3;
      }
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
    }
    const dst=batch.data;
    let j=0;
    for(const t of trees){
      const size=t[3]*scale,a=opacity(size);
      if(!a)continue;
      for(let corner=0;corner<4;corner++){
        dst[j++]=t[0];dst[j++]=t[1];dst[j++]=size;dst[j++]=t[2];dst[j++]=a;
      }
    }
    gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,dst.subarray(0,j),gl.STREAM_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform2f(viewport,w,h);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES,j/20*6,gl.UNSIGNED_INT,0);
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bindTexture(gl.TEXTURE_2D,texture);gl.useProgram(terrainProgram);
    return true;
  }
  let previous, data, count, faces, gridCols, gridRows, axisX;
  const routes=new WeakMap();
  const pool=[],visible=[];
  let buckets=new Uint32Array(0);
  // Immutable patch meshes own their own cache, including on an overlap.
  const treeHeights=new WeakMap();
  let spare, staged, rows=0, spareW=0, spareH=0;
  // Upload at most 192 rows per frame to a second texture. A seek or
  // short final strip can finish on demand. Never display partial textures.
  render.stage=photo=>{
    if(!layer||photo===previous||gl&&(!gl2||gl.isContextLost()))return;
    if(staged!==photo){staged=photo;rows=0}
    const {width:w,height:h}=photo;
    if(rows===h)return;
    const n=Math.min(192,h-rows);
    if(!gl&&photo.rgba)return;
    const strip=photo.rgba?photo.rgba.subarray(rows*w*4,(rows+n)*w*4):
      photo.getContext('2d').getImageData(0,rows,w,n).data;
    if(!gl){
      if(spare?.length!==4*w*h)spare=new Uint8ClampedArray(4*w*h);
      spare.set(strip,4*w*rows);
      rows+=n;
      return;
    }
    if(!spare){
      spare=gl.createTexture();
      if(!spare)return;
      configure(spare);
    }else gl.bindTexture(gl.TEXTURE_2D,spare);
    try{
      if(w!==spareW||h!==spareH){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        spareW=w;spareH=h;
      }
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,rows,w,n,gl.RGBA,gl.UNSIGNED_BYTE,strip);
      rows+=n;
    }finally{
      gl.bindTexture(gl.TEXTURE_2D,texture);
    }
  };
  return render;
  function render(g,terrain,center,scale,bearing,tilt,photo=terrain.photo,verticalScale=1) {
    const renderer=gl2 ? "WebGL 2" : gl ? "WebGL 1" : "Canvas 2D";
    if(g.canvas.dataset.renderer!==renderer)g.canvas.dataset.renderer=renderer;
    const {map,height}=terrain, [west,south,east,north]=map.bounds;
    const xs=map.x_pixels, ys=map.y_pixels, cols=xs.length;
    // Topology depends only on grid dimensions. Keep both buffers
    // through texture swaps, even when the elevation source changes.
    if(cols!==gridCols||ys.length!==gridRows){
      gridCols=cols;gridRows=ys.length;
      count=(cols-1)*(gridRows-1)*6;
      faces=new Uint16Array(count);
      data=new Float32Array(cols*gridRows*5);
      axisX=new Float64Array(cols);
      let offset=0;
      for(let j=0;j<gridRows-1;j++)for(let i=0;i<cols-1;i++){
        const a=j*cols+i;
        faces[offset++]=a;faces[offset++]=a+1;faces[offset++]=a+cols;
        faces[offset++]=a+1;faces[offset++]=a+cols+1;faces[offset++]=a+cols;
      }
      if(gl)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
    }
    if (photo!==previous) {
      if (gl) {
      // Finish the final strip instead of uploading the entire mosaic twice.
      if(staged===photo&&spare&&rows<photo.height&&photo.height-rows<=192)render.stage(photo);
      if(staged===photo&&spare&&rows===photo.height){
        [texture,spare]=[spare,texture];
        spareW=previous?.width;spareH=previous?.height;
        gl.bindTexture(gl.TEXTURE_2D,texture);
      }else{
        const format=layer?gl.RGBA:gl.RGB;
        if(photo.rgba)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,photo.width,photo.height,0,gl.RGBA,gl.UNSIGNED_BYTE,photo.rgba);
        else gl.texImage2D(gl.TEXTURE_2D,0,format,format,gl.UNSIGNED_BYTE,photo);
      }
      if(staged===photo){staged=null;rows=0}
      } else if(photo.rgba){
        pixels=photo.rgba;
        staged=null;rows=0;
      } else if(layer&&photo.getContext){
        // Reuse the CPU-backed mosaic. Read only the outstanding rows
        // if the camera arrives before the staged copy has completed.
        const {width:w,height:h}=photo;
        if(staged===photo&&spare&&rows){
          if(rows<h)spare.set(photo.getContext('2d').getImageData(0,rows,w,h-rows).data,4*w*rows);
          [pixels,spare]=[spare,pixels];
        }else pixels=photo.getContext('2d').getImageData(0,0,w,h).data;
        staged=null;rows=0;
      } else {
        const source = document.createElement('canvas');
        source.width=photo.width; source.height=photo.height;
        const ctx=source.getContext('2d');
        ctx.drawImage(photo,0,0);
        pixels=ctx.getImageData(0,0,source.width,source.height).data;
      }
      previous=photo;
    }
    function bracket(axis,value) {
      let lo=0, hi=axis.length-1;
      while(hi-lo>1){const mid=(lo+hi)>>1;if(axis[mid]<=value)lo=mid;else hi=mid;}
      return [lo, Math.max(0,Math.min(1,(value-axis[lo])/(axis[hi]-axis[lo])))];
    }
    function altitude([lon,lat]){return elevationAt(lon,lat)}
    function elevationAt(lon,lat) {
      const [i,u]=bracket(xs,(lon-west)/(east-west)*map.width-.5);
      const [j,v]=bracket(ys,(north-lat)/(north-south)*map.height-.5);
      const a=j*cols+i;
      if(u+v<=1)return height[a]*(1-u-v)+height[a+1]*u+height[a+cols]*v;
      return height[a+cols+1]*(u+v-1)+height[a+cols]*(1-u)+height[a+1]*(1-v);
    }
    const w=g.canvas.clientWidth,h=g.canvas.clientHeight;
    const rad=bearing*Math.PI/180, c=Math.cos(rad),s=Math.sin(rad);
    const k=Math.cos(center[1]*Math.PI/180), base=altitude(center);
    const pitch=tilt*Math.PI/180, cosPitch=Math.cos(pitch), sinPitch=Math.sin(pitch);
    function project(lon,lat,z) {
      const x=(lon-center[0])*111195*k,y=(center[1]-lat)*111195;
      const forward=x*s+y*c, vertical=(z-base)*verticalScale;
      return [w/2+scale*(x*c-y*s),h/2+scale*(forward*cosPitch-vertical*sinPitch),-(forward*sinPitch+vertical*cosPitch)/200000];
    }
    // Match project() exactly, without creating an array per vertex.
    for(let i=0;i<cols;i++){
      const u=(xs[i]+.5)/map.width;
      axisX[i]=(west+u*(east-west)-center[0])*111195*k;
    }
    let p=0,index=0;
    for(const row of ys){
      const v=(row+.5)/map.height;
      const y=(center[1]-(north-v*(north-south)))*111195;
      for(let i=0;i<cols;i++){
        const x=axisX[i],forward=x*s+y*c,vertical=(height[index++]-base)*verticalScale;
        const px=w/2+scale*(x*c-y*s),py=h/2+scale*(forward*cosPitch-vertical*sinPitch);
        data[p++]=2*px/w-1;data[p++]=1-2*py/h;
        data[p++]=-(forward*sinPitch+vertical*cosPitch)/200000;
        data[p++]=(xs[i]+.5)/map.width;data[p++]=v;
      }
    }
    if(surface.width!==g.canvas.width || surface.height!==g.canvas.height){
      surface.width=g.canvas.width;surface.height=g.canvas.height;
    }
    if (gl) {
    gl.viewport(0,0,surface.width,surface.height);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    } else {
      scratch.direct=layer&&w===surface.width&&h===surface.height;
      rasterize(software,data,faces,pixels,photo.width,photo.height,scratch);
    }
    if(!gl&&layer&&w===surface.width&&h===surface.height){
      scratch.overlay=g;
      g.putImageData(scratch.image,0,0);
    }else if(!gl||!layer)g.drawImage(surface,0,0,w,h);
    const screen=point=>project(point[0],point[1],altitude(point)).slice(0,2);
    screen.trace=(ctx,segments)=>{
      let cached=routes.get(terrain);
      if(!cached||cached.segments!==segments){
        cached={segments,trace:createRouteTrace(segments)};
        routes.set(terrain,cached);
      }
      cached.trace(ctx,altitude,center,w,h,scale,k,c,s,cosPitch,sinPitch,base,verticalScale);
    };
    screen.visibleTrees=(minWidth=0)=>{
      const trees=terrain.trees;
      let n=0;
      // Stable screen-Y buckets, then exact subpixel ordering inside
      // each bucket. Reuse records and preserve tie order for blending.
      const bins=(h+76)*8;
      if(buckets.length<bins)buckets=new Uint32Array(bins);
      else buckets.fill(0,0,bins);
      let heights=treeHeights.get(terrain);
      if(!heights){
        heights=new Float64Array(trees.length).fill(NaN);
        treeHeights.set(terrain,heights);
      }
      // In this projection altitude only affects screen Y and depth.
      // Keep exactly the same margins and insertion order as the direct path.
      const packed=trees.data;
      const ranges=terrain.treeBlocks
        ? candidateTreeRanges(terrain.treeBlocks,center,w,scale,k,c,s)
        : [{start:0,end:trees.length}];
      for(const {start,end} of ranges)for(let i=start;i<end;i++){
        const tree=packed||trees[i],j=packed?4*i:0;
        const x=(tree[j]-center[0])*111195*k,y=(center[1]-tree[j+1])*111195;
        const u=w/2+scale*(x*c-y*s);
        if(u< -25||u>=w+25)continue;
        if(minWidth>0&&tree[j+3]*scale<=minWidth)continue;
        if(Number.isNaN(heights[i]))heights[i]=elevationAt(tree[j],tree[j+1]);
        const v=h/2+scale*((x*s+y*c)*cosPitch-(heights[i]-base)*verticalScale*sinPitch);
        if(v>=-20&&v<h+55){
          const t=pool[n]??(pool[n]=[0,0,0,0]);
          t[0]=u;t[1]=v;t[2]=tree[j+2];t[3]=tree[j+3];
          n++;buckets[Math.floor((v+20)*8)]++;
        }
      }
      visible.length=n;
      let sum=0;
      for(let i=0;i<bins;i++){
        const count=buckets[i];buckets[i]=sum;sum+=count;
      }
      for(let i=0;i<n;i++){
        const t=pool[i];
        let j=buckets[Math.floor((t[1]+20)*8)]++;
        visible[j]=t;
      }
      for(let i=1;i<n;i++){
        const t=visible[i];
        let j=i;
        while(j&&visible[j-1][1]>t[1]){visible[j]=visible[j-1];j--}
        visible[j]=t;
      }
      return visible;
    };
    screen.paintCrowns=(trees,atlas,scale,opacity)=>paintCrowns(trees,atlas,scale,opacity,w,h);
    return screen;
  };
}

// Sample textured triangles using a depth buffer when WebGL is unavailable.
function rasterize(ctx, data, faces, texture, tw, th, scratch) {
  const w=ctx.canvas.width, h=ctx.canvas.height;
  if(scratch.image?.width!==w||scratch.image?.height!==h){
    scratch.image=ctx.createImageData(w,h);
    scratch.depth=new Float32Array(w*h);
  }
  if(scratch.screen?.length!==data.length)scratch.screen=new Float32Array(data.length);
  const {image,depth,screen}=scratch;
  image.data.fill(0);depth.fill(Infinity);screen.set(data);
  for(let i=0;i<screen.length;i+=5) {
    screen[i]=(data[i]+1)*w/2; screen[i+1]=(1-data[i+1])*h/2;
  }
  for(let i=0;i<faces.length;i+=3) {
    const a=5*faces[i], b=5*faces[i+1], c=5*faces[i+2];
    const ax=screen[a], ay=screen[a+1], bx=screen[b], by=screen[b+1], cx=screen[c], cy=screen[c+1];
    if((ax<0&&bx<0&&cx<0)||(ay<0&&by<0&&cy<0)||
       (ax>=w&&bx>=w&&cx>=w)||(ay>=h&&by>=h&&cy>=h))continue;
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(det)<1e-8) continue;
    const xmin=Math.max(0,Math.floor(Math.min(ax,bx,cx))), xmax=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
    const ymin=Math.max(0,Math.floor(Math.min(ay,by,cy))), ymax=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
    for(let y=ymin;y<=ymax;y++) for(let x=xmin;x<=xmax;x++) {
      const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/det;
      const v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/det, t=1-u-v;
      if(Math.min(u,v,t)<-1e-6) continue;
      const z=u*data[a+2]+v*data[b+2]+t*data[c+2], idx=y*w+x;
      if(z>=depth[idx]) continue;
      depth[idx]=z;
      const tx=Math.min(tw-1,Math.max(0,Math.floor(tw*(u*data[a+3]+v*data[b+3]+t*data[c+3]))));
      const ty=Math.min(th-1,Math.max(0,Math.floor(th*(u*data[a+4]+v*data[b+4]+t*data[c+4]))));
      const from=(ty*tw+tx)*4,to=idx*4;
      for(let k=0;k<3;k++) image.data[to+k]=texture[from+k];
      image.data[to+3]=255;
    }
  }
  if(!scratch.direct)ctx.putImageData(image,0,0);
}
