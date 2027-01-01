import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Detached feasibility probe only. Never linked to the playable.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {cpus} from 'node:os';
import {loadScene} from './royal-stewardship-rs08-fixtures.mjs';
import {nwGalleryTheme} from '../../src/native/preview-gallery.js';
import {nwGeometryWorldPolygons} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
const [dir,out]=process.argv.slice(2);
const {record,bytes}=loadScene(dir,'illustrated');
const meter=nwCreateStructureMeter();
const boxes=JSON.parse(bytes).project.world.entities.filter(x=>x.kind==='building').map(e=>{
 const shapes=nwGeometryWorldPolygons(e,meter),p=shapes[0].outer;
 assert(shapes.length===1&&!shapes[0].holes.length&&p.length===4);
 const xs=p.map(v=>v.x),ys=p.map(v=>v.y);
 assert.equal(new Set(xs).size,2);assert.equal(new Set(ys).size,2);
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)];
});
assert.equal(boxes.length,2048);
const report={fixture:record.sha256,cpu:cpus()[0].model,storage:[],browsers:[]};
// Isolate the shared pixel ceiling from all document and history overhead.
// These are synthetic payloads, never submitted as accepted projects.
report.capacity=[];
for(const kind of ['flat','grain','noise']){
 const images=[];
 let seed=42;
 for(let i=0;i<4;i++){
  const rgba=Buffer.alloc(1024*1024*4);
  for(let j=0;j<rgba.length;j+=4){
   seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
   const v=kind==='flat'?0:seed&31;
   if(kind==='noise')rgba.writeUInt32LE(seed>>>0,j);
   else {rgba[j]=84+v;rgba[j+1]=120+v;rgba[j+2]=150+v;rgba[j+3]=255;}
   rgba[j]=(rgba[j]+i)&255;
  }
  const chunks=[];
  for(let j=0;j<rgba.length;j+=3069)chunks.push(rgba.subarray(j,j+3069).toString('base64'));
  images.push({format:'rgba8',width:1024,height:1024,rgba:chunks});
 }
 const payload=Buffer.from(JSON.stringify(images));
 const zipped=gzipSync(payload,{level:6});
 assert(gunzipSync(zipped).equals(payload));
 report.capacity.push({kind,pixels:4194304,decoded:16777216,json:payload.length,gzip:zipped.length});
}
for(const [name,value] of [['Illustrated',bytes],...[0,1,2].map(i=>{const t=nwGalleryTheme(i);return [t.name,Buffer.from(JSON.stringify(t))];})]){
 let resources=0,decoded=0;
 JSON.parse(value,(k,v)=>{if(v?.format==='rgba8'&&Array.isArray(v.rgba)){decoded+=4*v.width*v.height;resources++;}return v;});
 report.storage.push({name,resources,decoded,json:value.length,gzip:gzipSync(value,{level:6}).length});
}
async function compare(boxes){
 const w=1024,h=640,canvas=()=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const c=canvas().getContext('2d'),gl=canvas().getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
 const result={webgl2:!!gl,views:[]};
 let program,offset,zoom;
 if(gl){
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  result.renderer=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  program=gl.createProgram();
  function attach(type,code){
   const shader=gl.createShader(type);gl.shaderSource(shader,'#version 300 es\n'+code);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);
  }
  attach(gl.VERTEX_SHADER,`layout(location=0) in vec4 box;
   uniform vec2 offset; uniform float zoom;
   void main(){
    vec2 corner=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
    vec2 p=(box.xy+corner*box.zw-offset)*zoom;
    gl_Position=vec4(p/vec2(512.,320.),0.,1.);
   }`);
  attach(gl.FRAGMENT_SHADER,'precision highp float; out vec4 color; void main(){color=vec4(132.,78.,54.,255.)/255.;}');
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);offset=gl.getUniformLocation(program,'offset');zoom=gl.getUniformLocation(program,'zoom');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(boxes.flat()),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);
 }
 const pixels=new Uint8Array(w*h*4);
 for(const [name,x,y,z] of [['local',13,12,4],['overview',1226.57,1390.51,.1]]){
  const row={name,canvas:[],gl:[]};result.views.push(row);
  function draw2(){
   c.fillStyle='black';c.fillRect(0,0,w,h);c.fillStyle='#844e36';
   for(const [a,b,s,t] of boxes)c.fillRect(w/2+(a-x)*z,h/2-(b+t-y)*z,s*z,t*z);
   return c.getImageData(0,0,w,h).data;
  }
  function drawGL(){
   gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(offset,x,y);gl.uniform1f(zoom,z);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,boxes.length);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  }
  let ref;
  for(let i=-3;i<24;i++)for(const key of i%2?['canvas','gl']:['gl','canvas']){
   if(!gl&&key==='gl')continue;
   const start=performance.now();if(key==='canvas')ref=draw2();else drawGL();
   if(i>=0)row[key].push(performance.now()-start);
  }
  if(gl){
   let ink=0,different=0;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=ref[4*(j*w+i)],b=pixels[4*((h-1-j)*w+i)];
    if(a||b)ink++;if(a!==b)different++;
   }
   Object.assign(row,{ink,different});
  }
  if(!ref.some((v,i)=>i%4===0&&v>0))throw Error('Empty Canvas pass');
 }
 const ext=gl?.getExtension('WEBGL_lose_context');
 if(ext){
  result.loss=await new Promise(resolve=>{
   const timer=setTimeout(()=>resolve('timeout'),3000);
   gl.canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();clearTimeout(timer);resolve(gl.isContextLost()&&c.getImageData(0,0,1,1).data[3]===255);
   },{once:true});ext.loseContext();
  });
 }
 return result;
}
for(const engine of SUPPORTED_BROWSERS){
 const browser=await (await import('playwright')).chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  report.browsers.push({engine,version:browser.version(),...await page.evaluate(compare,boxes)});
 }finally{await browser.close();}
}
writeFileSync(out,JSON.stringify(report,null,2)+'\n');
