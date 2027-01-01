import {terrain} from './bands.mjs';
import {nwPrepareTerrainBands} from '../../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../../src/native/engine/world-structure.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const baseline=JSON.parse(readFileSync(new URL('../rel02/world.json',import.meta.url)));
export function replay(dir,observe=null){
const report=[];
for(const {recipe,result} of baseline.rows){
 const {sha256,trace}=JSON.parse(gunzipSync(readFileSync(dir+'/'+recipe.seed+'.gz')));
 assert.equal(sha256,result.sha256);
 const stats={name:recipe.name,seed:recipe.seed,sha256,snapshots:trace.length,calls:0,uniquePerSnapshot:0,
  onBand:0,rimCalls:0,triangles:[],vertices:0,edgeSamples:0,exactRims:0};
 const cache=new Map();
 for(const [index,{bands,queries}] of trace.entries()){
  const adapter=terrain(bands,cache);
  stats.triangles.push(adapter.count);
  const compare=observe?.(bands,recipe,index);
  function check(p,expected,label,n=1){
   const actual=adapter.surface(p);
   compare?.(p,expected,label,n);
   assert.deepEqual(actual,expected,JSON.stringify({seed:recipe.seed,index,label,p,actual,expected}));
  }
  for(const [x,y,answer,n] of queries){
   check({x,y},answer,'World',n);stats.calls+=n;stats.uniquePerSnapshot++;
   if(answer.kind==='cliff')stats.rimCalls+=n;
   else if(answer.bandId!==null)stats.onBand+=n;
  }
  const entities=bands.map(([id,parentId,deltaMm,outer])=>({id,kind:'terrainBand',origin:'generated',
   payload:{name:'Probe',parentId,deltaMm},geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]}}));
  const native=nwPrepareTerrainBands(entities,nwCreateStructureMeter());
  for(const [id,,,r] of bands)for(const [i,a] of r.entries()){
   const b=r[(i+1)%r.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
   const vertex=native.surface(a);
   assert.equal(vertex.bandId,id);assert.equal(vertex.kind,'cliff');
   check(a,vertex,'vertex');stats.vertices++;
   for(const d of [0,-1e-11,1e-11,-0.001,0.001]){
    const p={x:(a.x+b.x)/2-d*dy/len,y:(a.y+b.y)/2+d*dx/len};
    const expected=native.surface(p);
    if(expected.kind==='cliff')stats.exactRims++;
    check(p,expected,'edge '+d);stats.edgeSamples++;
   }
  }
 }
 assert(stats.calls>0);
 report.push(stats);
 console.error(stats.name,stats.calls,stats.vertices);
}
return report;
}
if(import.meta.main)console.log(JSON.stringify(replay(process.argv[2]),null,2));
