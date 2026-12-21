// Run with --expose-gc. Each process measures one implementation.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {terrain} from '../rel03/bands.mjs';
import {session,indexedMesh} from './velocity.mjs';
import {prepare} from '../rel02/ground.mjs';
import assert from 'node:assert/strict';
const [dir,mode]=process.argv.slice(2);
assert(['reference','indexed'].includes(mode)&&global.gc);
const optimized=mode==='indexed';
const baseline=JSON.parse(readFileSync(new URL('../rel02/world.json',import.meta.url)));
const data=baseline.rows.flatMap(({recipe})=>JSON.parse(gunzipSync(readFileSync(dir+'/'+recipe.seed+'.gz'))).trace);
const inputs=data.map(t=>t.queries.flatMap(([x,y,,n])=>Array(n).fill({x,y})));
const time=fn=>{const start=performance.now();fn();return +(performance.now()-start).toFixed(3);};
const make=()=>{const cache=new Map();return optimized?session():rows=>terrain(rows,cache);};
const build=optimized?indexedMesh:prepare;
const tri=[];
for(let x=0;x<8;x++)for(let y=0;y<8;y++){
 const v=(x,y)=>[x,y,(x+y)/8];
 const a=v(x,y),b=v(x+1,y),c=v(x+1,y+1),d=v(x,y+1);
 for(const vertices of [[a,b,c],[a,c,d]])tri.push({vertices,support:'slope'});
}
function sample(){
 const revise=data.map(make);
 global.gc();
 const base=process.memoryUsage().heapUsed;
 let models;
 const prepareMs=time(()=>{models=data.map((t,i)=>revise[i](t.bands));});
 let sum=0;
 function query(){
  for(let i=0;i<data.length;i++)for(const p of inputs[i])sum+=models[i].surface(p).heightMm;
 }
 const firstMs=time(query),repeatMs=time(query);
 global.gc();
 const heapBytes=process.memoryUsage().heapUsed-base;
 const edits=data.map(({bands})=>{
  const edited=structuredClone(bands);
  if(edited.length)edited.find(b=>b[1]===null)[2]+=100;
  return edited;
 });
 const editMs=time(()=>{models=edits.map((rows,i)=>revise[i](rows));});
 const editedQueryMs=time(query);
 let mesh;
 const meshMs=time(()=>{mesh=build(tri);});
 const footprintMs=time(()=>{for(let i=0;i<10;i++)sum+=mesh.footprint([[0,0],[1,0],[1,1],[0,1]]).maxMm;});
 const roadMs=time(()=>{for(let i=0;i<5;i++)sum+=mesh.route([[0,4],[8,4]],0.5).grade.rise;});
 return {prepareMs,firstMs,repeatMs,heapBytes,editMs,editedQueryMs,meshMs,footprintMs,roadMs,sum};
}
const samples=[];
for(let i=0;i<4;i++){
 const row=sample();
 if(i)samples.push(row);
 console.error(mode,i,row.prepareMs,row.firstMs,row.repeatMs);
}
console.log(JSON.stringify({node:process.version,mode,samples,peakKiB:process.resourceUsage().maxRSS},null,2));
