'use strict';
// Load two copies of the offline worker with separate caches. Expose references
// for inspection only. No test code enters the preview or its compiler.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {sha,script}=require('../rco01/common.cjs');
const [file,mapFile]=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),require('./reference.json').sha256);
function realm(){
 const ctx=globalThis;ctx.postMessage=()=>{};
 vm.runInThisContext('globalThis.DedicatedWorkerGlobalScope=Object;'+script(body.toString()).source.replace('async function nwMountPreview(',
 'globalThis.tools={createPlacementSpace,yardClearance,nwRenderPlan,nwScatterPresentation,yardModel,nwVertexGuide,nwVertexVisual,decoratedWorld};async function nwMountPreview('));
 return {ctx,...ctx.tools};
}
const a=realm(),cold=realm();
if(!fs.existsSync(mapFile)){
 const p=structuredClone(require('../rdensity01/world.json'));
 const {stage,baseVersion,regionPlan,wildBase,wild,...rest}=p;
 let result,id=0;
 a.ctx.postMessage=data=>{if(data.error)throw Error(data.error);if(data.result)result=structuredClone(data.result)};
 const run=request=>{result=null;a.ctx.onmessage({data:{id:++id,request:structuredClone(request),measure:true}});assert(result);return result};
 const source=run({kind:'terrain',recipe:{...rest,formatVersion:baseVersion},tune:{}});
 const scene=run({kind:'regional',source,recipe:{...p,wild:{...wild,cover:75}},token:1,tune:{}});
 fs.writeFileSync(mapFile,Buffer.from(a.decoratedWorld(scene.bytes,70,{bounds:scene.recipe})),{flag:'wx'});
}
const doc=JSON.parse(fs.readFileSync(mapFile));
const {project}=doc;
const base=a.nwRenderPlan(project),river=base.areas.find(e=>e.waterKind==='river');
assert(river&&base.areas.filter(e=>e.kind==='parcel').length>300);
function survey(api,plan,doc,watch,studio=false){
 const {project,scatter,palette,canvas}=doc;
 const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
 return api.yardModel(plan,project,scatter,instances,canvas,studio,null,watch);
}
function digest(data){return sha(JSON.stringify([[...data.lots],data.items]))}
const hand=survey(a,base,doc,null,true);
assert(hand.hint.passes.size>100);
const hint=structuredClone(hand.hint);
a.yardModel.pending=hint;
function check(name,plan,d=doc){
 const counts={},timer={begin(){},count(k,n=1){counts[k]=(counts[k]||0)+n}};
 const actual=survey(a,plan,d,timer),expected=survey(cold,structuredClone(plan),d,null);
 assert.equal(digest(actual),digest(expected),name);
 console.log(name,actual.items.length,counts);return {counts,actual};
}
const accepted=check('handoff',structuredClone(base));
assert.equal(a.yardModel.pending,null);
assert.equal(check('identical reconstructed inputs',structuredClone(base),structuredClone(doc)).counts.yardModelReuse,1);
function moved(target,i,dx,dy){
 const guide=a.nwVertexGuide(base,target.id);
 return a.nwVertexVisual(base,guide,[guide.points[i].key],dx,dy);
}
const bank=moved(river,1,1.676,.466);
const result=check('river vertex',bank);
assert(result.counts.yardReuse>500&&result.counts.yardRebuilt>0);
assert.equal(check('direct hit',bank).counts.yardHit,1);
assert.equal(check('reconstructed bank',structuredClone(bank),structuredClone(doc)).actual.items,result.actual.items);
const again=check('repeat bank',moved(river,1,1.59,.46));
assert(again.counts.shoreReuse>0);
check('closing edge',moved(river,0,-7,4));
check('road vertex',moved(base.roads.find(r=>r.points.length>2),1,3,1));
check('parcel vertex',moved(base.areas.find(a=>a.kind==='parcel'),1,.2,.1));
const style=structuredClone(doc);
style.project.world.entities.find(e=>e.kind==='building').payload.tags=['castle','military'];
assert(check('changed tags',structuredClone(base),style).counts.yardRebuilt>0);
const wet=structuredClone(base),lot=wet.areas.find(e=>e.kind==='parcel'&&accepted.actual.lots.get(e.id).rows.length);
wet.areas.find(e=>e.id===river.id).polygons=structuredClone(lot.polygons);
const changed=check('relocated bank intersects occupied parcel',wet);
assert.notEqual(digest(changed.actual),digest(accepted.actual));
assert.notEqual(JSON.stringify(changed.actual.lots.get(lot.id).rows),JSON.stringify(accepted.actual.lots.get(lot.id).rows));
const less={...doc,canvas:{...doc.canvas,decorationDensity:25}};
assert(!check('density invalidation',structuredClone(base),less).counts.yardReuse);
check('restore',structuredClone(base));
console.log('PASS ordered yards, public decorations and picking rows match cold recomputation');

// Compare the grouped parity calculation directly to the independent
// original ring loop, including exact vertices and the closing edge.
const space=a.createPlacementSpace(base,[],true);
let checked=0;
for(const area of base.areas.filter(e=>e.kind==='waterBody'||e.kind==='terrainBand')){
 for(const poly of area.polygons)for(const ring of [poly.outer,...poly.holes]){
  if(ring.length<16)continue;
  for(let j=0;j<ring.length;j+=Math.ceil(ring.length/12)){
   const v=ring[j],u=ring[(j+ring.length-1)%ring.length];
   for(const p of [v,{x:v.x+1,y:v.y-2},{x:(v.x+u.x)/2,y:(v.y+u.y)/2}]){
    for(const inside of [undefined,true,false,null])for(const radius of [0,.09,1,6]){
     assert.equal(space.clear(p,ring,radius,true,inside),a.yardClearance(p,ring,radius,true,inside));checked++;
    }
   }
  }
 }
}
assert(checked>1000);console.log('PASS ring clearance and containment',checked);
