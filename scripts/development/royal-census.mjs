import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Batch IX. Detached from normal pushes. Each line is an independently admitted Studio preview.
import {nwStudioDefaults,nwStudioTown} from '../../src/native/preview-generation.js';
import {NW_ROAD_PATTERNS,NW_TOWN_CONTROLS,nwGenerateCrownTown} from '../../src/native/engine/town-generator.js';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function footprint(polygons){
 // Coarse normalized silhouettes. Normalize each local axis and quantize vertices to a 9 by 9 grid.
 const points=polygons[0].outer;
 const axis=k=>{const v=points.map(p=>p[k]),min=Math.min(...v);return x=>(x-min)/(Math.max(...v)-min);};
 const x=axis('x'),y=axis('y');
 return polygons.flatMap(p=>[p.outer,...p.holes].map(r=>r.map(v=>Math.round(x(v.x)*8)+9*Math.round(y(v.y)*8)).join('.'))).join('/');
}
export function sample(pattern,target,seed){
 const p=nwStudioDefaults();p.seed=seed;Object.assign(p.settings,{pattern,target});
 if(target>192){p.formatVersion=3;p.advanced={shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null};}
 const start=performance.now(),t=nwStudioTown(p),ms=Math.round(performance.now()-start);
 const doc=JSON.parse(new TextDecoder().decode(t.bytes)),{entities,relations}=doc.project.world;
 const rows=kind=>entities.filter(e=>e.kind===kind);
 const nodes=rows('junction'),index=new Map(nodes.map((v,i)=>[v.id,i])),roads=rows('road'),addresses=new Set(roads.map(r=>r.id));
 const graph=nodes.map(()=>[]),geometry=roads.map(({payload:r,geometry:g})=>{
  const a=index.get(r.startId),b=index.get(r.endId);graph[a].push(b);graph[b].push(a);
  const line=[nodes[a].geometry.position,...g.interior,nodes[b].geometry.position].map(q=>[q.x,q.y]);
  return [line,line.slice().reverse()].map(JSON.stringify).sort()[0];
 }).sort();
 const reached=new Set([0]);for(const id of reached)for(const n of graph[id])reached.add(n);
 assert.equal(reached.size,nodes.length);
 const links=k=>new Map(relations.filter(r=>r.kind===k).map(r=>[r.sourceId,r.targetId]));
 const paths=links('access-binding'),joins=links('connection'),houses=rows('building');
 assert.equal(houses.length,target);
 for(const h of houses)assert(addresses.has(joins.get(paths.get(h.id))));
 const civic=new Set(t.points.map(v=>v.id)),ordinary=houses.filter(h=>!civic.has(h.id));
 const shapes=ordinary.map(h=>footprint(h.geometry.polygons));
 const {project,canvas,scatter,formatVersion,requiredDomains}=doc;
 const replay=digest(JSON.stringify({project,canvas,scatter,formatVersion,requiredDomains}).replace(/[a-f0-9]{32}/g,'namespace'));
 return {pattern,target,seed,ms,replay,layout:digest(geometry),sequence:digest(shapes),variants:[...new Set(shapes)],graph,
  streets:roads.length,leaves:graph.filter(v=>v.length===1).length,cycles:roads.length-nodes.length+1,bytes:t.bytes.length};
}
// A degree-distance signature only prunes candidates. A complete bijection
// preserving distances proves equality even with renamed or reversed roads.
function describe(graph){
 const distances=graph.map((_,i)=>{
  const order=new Set([i]),d=graph.map(()=>-1);d[i]=0;
  for(const v of order)for(const w of graph[v])if(!order.has(w)){d[w]=d[v]+1;order.add(w);}
  return d;
 });
 const labels=distances.map(row=>row.map((d,i)=>d+':'+graph[i].length).sort().join(','));
 return {distances,labels,key:digest(labels.slice().sort())};
}
function equivalent(a,b){
 if(a.key!==b.key)return false;
 const options=a.labels.map(label=>b.labels.flatMap((v,i)=>v===label?[i]:[]));
 const order=options.map((_,i)=>i).sort((i,j)=>options[i].length-options[j].length);
 const used=new Map();
 function visit(k){
  if(k===order.length)return true;
  const u=order[k];
  next:for(const v of options[u]){
   if(used.has(v))continue;
   for(const [y,x] of used)if(a.distances[u][x]!==b.distances[v][y])continue next;
   used.set(v,u);if(visit(k+1))return true;used.delete(v);
  }
  return false;
 }
 return visit(0);
}
export function compare(first,second){
 assert.equal(first.length,second.length);
 const groups=new Map(),seen=new Set();
 for(const [i,row] of first.entries()){
  const {pattern,target,seed}=row,k=pattern+'-'+target,id=k+'-'+seed;
  assert(!seen.has(id));seen.add(id);
  assert(!row.error,id+': '+row.error);assert(!second[i].error);
  const {ms,...one}=row,{ms:other,...two}=second[i];assert.deepEqual(one,two,id);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(row);
 }
 return [...groups.values()].map(rows=>{
  const {pattern,target}=rows[0],classes=[];
  assert.deepEqual(rows.map(r=>r.seed),Array.from({length:32},(_,i)=>i));
  for(const r of rows){
   const g=describe(r.graph),prior=classes.find(c=>equivalent(c.g,g));
   if(prior)prior.seeds.push(r.seed);else classes.push({g,seeds:[r.seed]});
  }
  const unique=k=>new Set(rows.map(r=>r[k])).size;
  return {pattern,target,maps:rows.length,buildings:rows.length*target,streets:rows.reduce((a,b)=>a+b.streets,0),
   layouts:unique('layout'),networks:classes.length,sequences:unique('sequence'),variants:new Set(rows.flatMap(r=>r.variants)).size,
   repeats:classes.filter(c=>c.seeds.length>1).map(c=>c.seeds)};
 });
}

// Separately time the native generator, including independent project validation.
// Preview timing above includes its own generation, encoding, host open and scene preparation.
export function core(target,seed){
 const p=nwStudioDefaults();p.settings.target=target;
 const section=layer=>Object.fromEntries(Object.keys(NW_TOWN_CONTROLS[layer]).map(k=>[k,p.settings[k]]));
 const input={name:p.name,preset:'large',seed,worldNamespace:'33e89142f98b405ebeab31450966821c',allocationNamespace:'d2e1fdabb32844eaace45408efa31351'};
 const start=performance.now();
 const t=nwGenerateCrownTown(input,section('settlement'),section('roads'),section('parcels'),p.settings.form,p.settings.mode,{},p.places,{});
 const engine=Math.round(performance.now()-start);
 assert.equal(t.evidence.requiredBindings,target);
 return {seed,target,engine,work:t.evidence.work.spent};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [cmd='matrix',...args]=process.argv.slice(2);
 const emit=(pattern,n,i)=>{
  try{console.log(JSON.stringify(sample(pattern,n,i)));}
  catch(error){console.log(JSON.stringify({pattern,target:n,seed:i,error:error.message}));process.exitCode=1;}
 };
 if(cmd==='matrix'){
  const patterns=args.length?args:NW_ROAD_PATTERNS;
  for(const pattern of patterns)for(const n of pattern==='organic'?[72,18,160]:[72])for(let i=0;i<32;i++)emit(pattern,n,i);
 }else if(cmd==='compare'){
  assert.equal(args.length,2);
  const [a,b]=args.map(f=>readFileSync(f,'utf8').trim().split('\n').map(line=>JSON.parse(line)));
  assert.equal(a.length,288);
  const groups=compare(a,b);
  console.log(JSON.stringify(groups,null,2));
  assert.deepEqual(groups.map(g=>g.pattern+g.target).sort(),[...NW_ROAD_PATTERNS.map(v=>v+'72'),'organic18','organic160'].sort());
  for(const g of groups)assert(g.layouts===32&&g.networks>=24&&g.sequences===32&&g.variants>=30,g.pattern+' '+g.target);
 }else if(cmd==='browser-check'){
  assert.equal(args.length,3);
  const [matrix,scale,results]=args.map(f=>readFileSync(f,'utf8'));
  const key=r=>[r.pattern,r.target,r.seed].join('/');
  const expected=new Map([matrix,scale].flatMap(text=>text.trim().split('\n').map(line=>{const r=JSON.parse(line);return [key(r),r.replay];})));
  const rows=JSON.parse(results);
  assert.equal(rows.length,50);
  for(const engine of SUPPORTED_BROWSERS){
   const selected=rows.filter(r=>r.engine===engine);
   assert.equal(selected.length,25);
   const keys=[...NW_ROAD_PATTERNS.map(id=>id+'/72/0'),...[1,2,3].map(i=>'organic/72/'+i),
    ...[0,17,42].flatMap(i=>[25,100,500,1000,2048].map(n=>'organic/'+n+'/'+i))];
   assert.deepEqual(selected.map(key).sort(),keys.sort());
   for(const row of selected){
    assert.equal(row.count,row.target);
    assert(expected.has(key(row))&&row.replay);
    assert.equal(row.replay,expected.get(key(row)),engine+' '+key(row));
   }
   console.log(engine,selected.length,'matched');
  }
 }else if(cmd==='core'){
  core(25,42);
  for(const seed of [0,17,42])for(const n of [25,100,500,1000,2048])console.log(JSON.stringify(core(n,seed)));
 }else if(cmd==='scale'){
  sample('organic',25,42);
  for(const seed of [0,17,42])for(const n of [25,100,500,1000,2048])emit('organic',n,seed);
 }else throw Error('Expected matrix, core, scale, compare or browser-check');
}

// Use an isolated offline Playwright page and a disposable build directory.
// Only the test copy exposes the measurement hook. No shipping script imports this file.
export async function censusBrowser(page,engine,directory){
 const path=resolve(directory,'mappo-new-world.html');
 const rows=[];
 assert(SUPPORTED_BROWSERS.includes(engine));
 const instrumented=resolve(directory,'census-'+engine+'.html');
 const html=await readFile(path,'utf8');
 assert.equal(html.split('nwMountPreview();').length,2);
 const inject=()=>{
  window.census=async(pattern,target,seed,shot)=>{
   const p=nwStudioDefaults();Object.assign(p.settings,{pattern,target});p.seed=seed;
   if(target>192){p.advanced=nwNewTownOptions();p.formatVersion=3;}
   const start=performance.now(),town=nwStudioTown(p),ready=performance.now();
   const canvas=document.createElement('canvas'),width=canvas.width=960,height=canvas.height=640;
   const camera=nwFitCamera(town.plan.bounds,width,height);
   if(shot)camera.zoom=.68;
   const ctx=canvas.getContext('2d'),paint=performance.now();
   nwRenderPresentation(ctx,nwComposePresentation(town.scene,{camera,width,height,quality:'maximum',architecture:{roofDetail:true,roofShadows:true}}));
   ctx.getImageData(0,0,1,1);
   const shown=performance.now(),host=nwCreateEditorHost(),opening=performance.now();
   host.open(town.bytes);
   const end=performance.now(),doc=host.view().document;
   const {project,canvas:appearance,scatter,formatVersion,requiredDomains}=doc;
   const data=JSON.stringify(JSON.stringify({project,canvas:appearance,scatter,formatVersion,requiredDomains}).replace(/[a-f0-9]{32}/g,'namespace'));
   const replay=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))].map(x=>x.toString(16).padStart(2,'0')).join('');
   return {pattern,target,seed,studio:Math.round(ready-start),paint:Math.round(shown-paint),preview:Math.round(shown-start),reopen:Math.round(end-opening),count:project.world.entities.filter(e=>e.kind==='building').length,replay,
    image:shot?canvas.toDataURL('image/jpeg',.83).split(',')[1]:null};
  };
 };
 await writeFile(instrumented,html.replace('nwMountPreview();',()=> '('+inject.toString()+')();\nnwMountPreview();'));
 await page.goto(pathToFileURL(instrumented).href);
 const trial=async(pattern,n,seed,shot=false)=>{
  const {image,...row}=await page.evaluate(args=>window.census(...args),[pattern,n,seed,shot]);
  assert.equal(row.count,n);
  rows.push({engine,...row});
  if(image)await writeFile(resolve(directory,pattern+'_'+seed+'.jpg'),Buffer.from(image,'base64'));
 };
 for(const pattern of ['organic','grid','radial','concentric','branching','linear','hybrid'])await trial(pattern,72,0,engine==='chromium');
 for(const seed of [1,2,3])await trial('organic',72,seed,engine==='chromium');
 for(const seed of [0,17,42])for(const n of [25,100,500,1000,2048])await trial('organic',n,seed);
 return rows;
}
