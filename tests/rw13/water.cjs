// node --expose-internals tests/rw13/water.cjs editor.html out.json (--baseline|rw12.json) [--browsers] [--rw13|--rw14]
// Use only trusted, pinned builds. Run the same compiled water renderer and fixtures on each engine.
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {join}=require('node:path');
const {createCanvas,Canvas,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas');
const {opened,sha,writeNew}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');

async function exercise(api,make,digest){
 const ring=(pts)=>pts.map(([x,y])=>({x,y}));
 const body=(id,waterKind,points,holes=[])=>({id,waterKind,kind:'waterBody',
  polygons:[{outer:ring(points),holes:holes.map(ring)}]});
 const lake=body('pool','lake',[[-21,-10],[-9,-16],[15,-7],[18,11],[4,19],[-19,12]],
  [[[-8,-2],[-6,7],[2,5],[3,-4]]]);
 const river=body('channel','river',[[7,-7],[25,-6],[57,10],[59,18],[26,1],[8,1]]);
 const falls={...river,falls:[{bandId:'ledge',riseMm:7200,lip:ring([[29,-4],[26,1]])}]};
 const sea=body('sea','ocean',[[-116,-40],[-58,-29],[-47,4],[-52,32],[-119,52]]);
 const hidden=body('far','lake',[[800,630],[880,618],[899,706],[811,700]]);
 const hashes={},scratch={},sources={},tiles=new Set();
 async function draw(name,list=[lake],{x=0,y=0,z=4.625,dpr=1,seed='A',style={},groundDetail=true,shift=0}={}){
  const c=make(),width=848,height=448;
  c.width=width*dpr;c.height=height*dpr;
  const ctx=c.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,shift,0);
  const ok=api.nwDrawWaterScene(ctx,list,{width,height,camera:{x,y,zoom:z},groundDetail,
    waterOptions:()=>style},seed,new Map([['ledge',17]]));
  if(!ok)throw Error('Water fallback '+name);
  const cache=api.NW_WATER_CONTEXTS.get(ctx);
  const entries=Array.from(cache.tiles.values(),v=>v.tile??v);
  if(entries.length>8)throw Error('Texture cache overflow');
  if(shift&&(cache.edge.width!==c.width||cache.edge.height!==c.height))throw Error('Translated draw needs full-size scratch');
  const rgba=ctx.getImageData(0,0,c.width,c.height).data;
  if(!rgba.some(v=>v))throw Error('Empty image '+name);
  // Keep the extra cache probes out of the pinned 14-frame comparison.
  if(!name)return {entries,hash:await digest(rgba)};
  sources[name]=entries;
  for(const s of entries)tiles.add(s);
  scratch[name]=cache.edge.width*cache.edge.height;
  hashes[name]=await digest(rgba);
 }
 await draw('island');
 await draw('repeat');
 await draw('pan',[lake],{x:4.75,y:-3.5});
 await draw('zoom',[lake],{z:6.25});
 await draw('world',[lake],{seed:'B'});
 await draw('style',[lake],{style:{color:'#237b97ff',variation:.23}});
 await draw('river',[river]);
 await draw('overlap',[river,lake,sea,hidden]);
 await draw('edge',[lake,river],{x:-55.125,y:1.26,z:8.3});
 await draw('fractional',[river,lake,sea],{x:1.8,y:-2.75,z:3.67,dpr:1.25});
 await draw('cascade',[lake,falls]);
 await draw('plain',[lake,river],{groundDetail:false});
 await draw('translated',[river,lake],{shift:2.5});
 await draw('return');
 api.framesComplete?.();
 const first=sources.island[0];
 const result={hashes,scratch,uniqueTiles:tiles.size,
  retained:['repeat','pan','zoom','return'].every(k=>sources[k].at(-1)===first),
  isolated:['world','style','river'].every(k=>sources[k].at(-1)!==first)};
 if(api.checkEviction){
  // Fill the shared cache with nine fresh styles across nine new contexts.
  const probes=[];
  for(let i=0;i<9;i++)probes.push(await draw(null,[lake],{style:{color:'#4'+i+'8099ff'}}));
  const full=probes.at(-1).entries;
  const rebuilt=await draw(null);
  result.eviction={capacity:full.length,styles:new Set(probes.map(p=>p.hash)).size,
   discarded:!full.includes(first)&&!full.includes(probes[0].entries.at(-1)),
   regenerated:rebuilt.entries.at(-1)!==first&&rebuilt.hash===hashes.island};
 }
 return result;
}

async function main(){
 const [file,out,reference,...flags]=process.argv.slice(2);
 const browsers=flags.includes('--browsers'),archived=flags.find(x=>x==='--rw13'||x==='--rw14');
 assert(reference&&flags.length===Number(browsers)+Number(!!archived));
 const baseline=reference==='--baseline',prior=require('../rw12/reference.json');
 const input=opened(file);
 const expected=baseline?prior:archived==='--rw13'?require('./reference.json'):
  archived==='--rw14'?require('../rw14/reference.json'):require('../../scripts/development/current-preview.cjs').currentPreview().reference;
 if(baseline||archived)assert.equal(expected.milestone,baseline?'RW-12':'RW-'+archived.slice(4));
 assert.equal(input.sha256,expected.sha256);
 const {prefix,suffix}=select(input).cuts;
 const code=prefix+'return {nwDrawWaterScene,NW_WATER_CONTEXTS,checkEviction:'+!baseline+'};'+suffix;
 const created=[],doc={createElement(){const c=createCanvas(1,1);created.push(c);return c}};
 const api=new Function('document','OffscreenCanvas','Path2D','DOMMatrix','ImageData',code)(doc,Canvas,Path2D,DOMMatrix,ImageData);
 let frameAllocations;
 api.framesComplete=()=>{frameAllocations=created.filter(c=>c.width===128&&c.height===128).length};
 const node=await exercise(api,()=>Object.assign(createCanvas(1,1),{ownerDocument:doc}),sha);
 node.allocations=frameAllocations;
 const results={node};
 if(browsers){
  const run=spawnSync('python3',['-B',join(__dirname,'water.py')],{
   input:JSON.stringify({code,exercise:exercise.toString()}),encoding:'utf8',timeout:65000});
  if(run.status!==0)throw Error(run.stderr||String(run.error));
  Object.assign(results,JSON.parse(run.stdout));
 }
 const report={sha256:input.sha256,baseline,results};
 const original=!baseline&&opened(reference),ref=original&&JSON.parse(original.bytes);
 if(!baseline){
  assert(ref.baseline&&ref.passed&&ref.sha256===prior.sha256);
  report.reference=original.sha256;
 }
 for(const [engine,row] of Object.entries(results)){
  const h=row.hashes;
  assert.equal(h.island,h.repeat);assert.equal(h.island,h.return);
  assert.notEqual(h.world,h.island);assert.notEqual(h.style,h.island);
  assert.equal(new Set(Object.values(h)).size,12);
  if(!baseline){
   const before=ref.results[engine];
   assert.equal(row.version,before.version);
   const differences=Object.keys(before.hashes).filter(k=>h[k]!==before.hashes[k]);
   console.log(engine,'different frames',differences,'scratch pixels',row.scratch.island,'tiles',row.uniqueTiles);
   assert.deepEqual(h,before.hashes,engine+' water pixels');
   assert(row.scratch.island>0&&row.scratch.island<before.scratch.island,engine+' smaller island scratch');
   assert.equal(row.scratch.translated,before.scratch.translated,engine+' translated fallback');
   assert(row.retained&&row.isolated,engine+' water tile keys');
   assert.deepEqual(row.eviction,{capacity:8,styles:9,discarded:true,regenerated:true},engine+' water tile eviction');
   if(engine==='node')assert(row.allocations<before.allocations);
  }
  console.log('PASS',engine,Object.keys(h).length,'water frames,',row.uniqueTiles,'unique source tiles');
 }
 report.passed=true;writeNew(out,report);
}
main().catch(err=>{console.error(err);process.exitCode=1});
