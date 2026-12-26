// Inspect the files that the current standalone actually includes, with the
// independent linker and compiler cross-check from RS-07.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function dependencies({entry,files,edges}){
 const paths=files.map(([name])=>name).sort();
 const out=new Map(paths.map(path=>[path,new Set()]));
 for(const [from,,to] of edges){
  assert(out.has(from)&&out.has(to),'unregistered import');
  out.get(from).add(to);
 }
 const pairs=paths.flatMap(a=>[...out.get(a)].sort().map(b=>[a,b]));
 function reach(start){
  const seen=new Set(),todo=[start];
  while(todo.length){
   const a=todo.pop();
   if(seen.has(a))continue;
   seen.add(a);
   for(const b of out.get(a))todo.push(b);
  }
  return seen;
 }
 const closure=new Map(paths.map(a=>[a,reach(a)]));
 assert.equal(closure.get(entry).size,paths.length,'unreachable files');
 // Mutual reachability is an equivalence relation. Count groups once,
 // independently of traversal order or the number of back edges.
 const assigned=new Set(),cycles=[];
 for(const a of paths){
  if(assigned.has(a))continue;
  const group=paths.filter(b=>closure.get(a).has(b)&&closure.get(b).has(a));
  for(const b of group)assigned.add(b);
  if(group.length>1||out.get(a).has(a))cycles.push(group);
 }
 const preview=path=>/(^|\/)preview-/.test(path);
 return {paths,pairs,cycles,
  domainToPreview:pairs.filter(([a,b])=>a.startsWith('engine/')&&!preview(a)&&preview(b)),
  scatterViews:[...(closure.get('engine/world-scatter.js')??[])].filter(preview).sort()};
}

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
async function scatter(){
 // Run as the first application import in a fresh Node process. Fail even
 // if a future dependency tries loading a view indirectly or dynamically.
 assert.equal(typeof globalThis.document,'undefined');
 registerHooks({resolve(specifier,context,next){
  const result=next(specifier,context);
  assert(!/\/preview-[^/]+\.js$/.test(result.url),'scatter reached '+result.url);
  return result;
 }});
 const {nwEvaluateScatter,nwScatterStampBounds}=await import('../../src/native/engine/world-scatter.js');
 const {nwCreateStructureMeter}=await import('../../src/native/engine/world-structure.js');
 const {project,scatter:state}=JSON.parse(readFileSync(new URL('../../tests/fixtures/royal-stewardship/rs05-original.json',import.meta.url)));
 const entities=new Map(project.world.entities.map(e=>[e.id,e]));
 const stamp=project.world.entities.find(e=>e.kind==='assetDefinition');
 const m=nwCreateStructureMeter(),{mesh,radius,legacy}=nwScatterStampBounds(stamp,entities,m);
 const boundsWork=m.snapshot().spent;
 const variants=['grid-jitter-1','grid-jitter-2'].map(algorithm=>{
  const meter=nwCreateStructureMeter(),s=structuredClone(state);
  s.sources[0].algorithm=algorithm;
  const {instances}=nwEvaluateScatter(s,project,meter);
  return {algorithm,count:instances.length,digest:digest(instances),work:meter.snapshot().spent};
 });
 return {mesh:digest(mesh),radius,legacy,boundsWork,variants};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv[2]==='scatter')console.log(JSON.stringify(await scatter()));
 else{
  const {auditGraph}=await import('./royal-stewardship-rs07-graph.mjs');
  const graph=await auditGraph();
  console.log(JSON.stringify({htmlSha256:graph.htmlSha256,graphSha256:graph.graphSha256,...dependencies(graph)}));
 }
}
