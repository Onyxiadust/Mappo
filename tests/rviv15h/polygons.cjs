// Compare the active geometry validator in both verified offline builds.
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
function load(file,pin,probe){
 const raw=opened(file);assert.equal(raw.sha256,pin);
 const {prefix,suffix}=select(raw).cuts;
 const fields='nwBeginInfrastructureStructure,nwValidateGeometry,nwPhysicalEditMeter,nwEmptyProject,nwTerrainModel,observeAcceleration,nwAccelerationRing';
 return Function(prefix+'return {'+fields+(probe?',nwLabelPolygons,nwLabelTerrainChecks':'')+'};'+suffix)();
}
const before=load(process.argv[2],require('../rviv15g/reference.json').sha256,false);
const after=load(process.argv[3],require('./reference.json').sha256,true);
function freeze(x){
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){
  for(const v of Object.values(x))freeze(v);
  Object.freeze(x);
 }
 return x;
}
const ns='b'.repeat(32),address=i=>'e:'+ns+':'+i;
const building=(geometry,i=1)=>({kind:'building',origin:'authored',id:address(i),geometry,
 payload:{functionalClass:'decorative',height:3,ports:[],label:'Birch'}});
const area=(kind,i,outer)=>({id:address(i),kind,origin:'authored',
 geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
 payload:kind==='terrainBand'?{name:'Hill',parentId:null,deltaMm:1000}:{role:'conceptual'}});
const ring=(x=0.25,y=0.5,d=5)=>[{x,y},{x:x+d,y},{x:x+d,y:y+d},{x,y:y+d}];
const geom=(polygons=[{outer:ring(),holes:[]}],x=0,y=0,rotation=0)=>freeze({
 kind:'localArea',polygons,transform:{x,y,z:0,rotation}});
const template=before.nwEmptyProject('a'.repeat(32),ns,'East');
template.world.allocation.namespaces[0].highWater=6;
const root=freeze({...template,world:{...template.world,entities:[building(geom())]}});
const make=(g,...other)=>freeze({...root,world:{...root.world,entities:[building(g),...other]}});
const label={operation:'building-label',targetId:address(1)};
const budget=16000000;
let checks=0,boundaries=0,refusals=0;
function run(api,p,role,{limit=budget,eligible=true,telemetry=false,intent=label,preload=null,observe=false}={}){
 const m=api.nwPhysicalEditMeter(limit);
 let close;
 try{
  close=api.nwBeginInfrastructureStructure(m,role!=='proposed');
  api.nwTerrainModel.landMeter(m,eligible,intent,role==='original'?p:root);
  if(preload)api.nwAccelerationRing(preload,1,m);
  const check=()=>api.nwValidateGeometry(p,m,{broadPhase:'adaptive',pairTelemetry:telemetry});
  const {value,rows}=observe?api.observeAcceleration(check):{value:check(),rows:[]};
  const calls=rows.filter(x=>x.kind==='polygon-check').reduce((n,r)=>n+r.calls,0);
  return {record:{value,work:m.snapshot()},calls};
 }catch(e){
  assert(e.diagnostic,e.stack);
  return {record:{error:e.diagnostic,message:e.message,work:m.snapshot()}};
 }finally{
  close?.();
  assert(!api.nwLabelTerrainChecks?.has(m));
 }
}
function compare(p,role,options){
 const x=run(before,p,role,options),y=run(after,p,role,options);
 assert.deepEqual(y.record,x.record);
 checks++;
 if(y.record.error)refusals++;
 return {...y,normal:x.calls};
}
const phases=['proposed','reconstructed','original'];
const g=geom(),region=area('region',2,ring(18.25,0.5)),band=area('terrainBand',3,ring(35.25,1.5,8));
const p=make(g,region,band);
for(const phase of phases){
 const tables=after.nwLabelPolygons[phase];
 assert(!tables.source.has(g.polygons)&&!tables.world.has(g)&&!tables.terrain.has(band.geometry.polygons));
 const first=compare(p,phase,{observe:true});
 assert(first.record.value,first.record.message);assert.equal(first.normal,first.calls);
 assert(tables.source.has(g.polygons)&&tables.world.has(g)&&tables.terrain.has(band.geometry.polygons));
 const warm=compare(p,phase,{observe:true});
 assert.equal(warm.calls,0);assert(warm.normal>=5);
 for(const opts of [{eligible:false},{telemetry:true},{intent:{...label,operation:'building-height'}}]){
  const result=compare(p,phase,{...opts,observe:true});
  assert(result.normal>0);assert.equal(result.calls,result.normal);
 }
 const b=make(g);
 const end=compare(b,phase).record.work.spent;
 for(let n=1;n<=end+1;n++){
  const out=compare(b,phase,{limit:n});
  if(n<end)assert.equal(out.record.error.code,'RESOURCE_EXHAUSTED');
  else assert(out.record.value);
  boundaries++;
 }
 // Verify the detached unfiltered path at every failure boundary too.
 const terrainLimit=compare(p,phase).record.work.spent;
 for(let n=1;n<=terrainLimit+1;n++){
  const out=compare(p,phase,{limit:n});
  if(n<terrainLimit)assert.equal(out.record.error.code,'RESOURCE_EXHAUSTED');
  else assert(out.record.value);
  boundaries++;
 }
 const projected=geom(g.polygons,4.5,-2,0.4);
 const moved=compare(make(projected),phase,{observe:true});
 assert(moved.record.value);assert.equal(moved.calls,1);
 assert.equal(compare(make(projected),phase,{observe:true}).calls,0);
 const badPose=geom(g.polygons,100000,0);
 const badShape=geom([{outer:ring().reverse(),holes:[]}]);
 const holed=geom([{outer:ring(),holes:[ring(1.25,1.5,2).reverse()]}]);
 const multi=geom([...holed.polygons,{outer:ring(10.5,1.25,3),holes:[]}]);
 for(const valid of [holed,multi]){
  const tested=make(valid);
  assert(compare(tested,phase,{observe:true}).calls>0);
  assert.equal(compare(tested,phase,{observe:true}).calls,0);
 }
 for(const invalid of [
  make(badPose),make(badShape),make(geom([{outer:ring(0,0,0.001),holes:[]}])),
  make(geom([{outer:ring(),holes:[ring(4,4,3).reverse()]}])),
  make(geom([{outer:ring(),holes:[ring(1,1,2).reverse(),ring(2,2,2).reverse()]}])),
  make(geom([...holed.polygons,{outer:ring(3.5,3.5),holes:[]}])),
  make(g,area('region',2,ring().reverse())),make(g,area('terrainBand',3,ring(35,2).reverse())),
  make(g,building(geom(g.polygons,1),2))
 ]){
  for(let i=0;i<2;i++)assert(compare(invalid,phase).record.error,JSON.stringify(invalid));
  assert(compare(p,phase).record.value);
 }
 assert(!tables.world.has(badPose));assert(!tables.source.has(badShape.polygons));
 // Translation-equivalent integer triangles can have different charges
 // on a populated Apply meter. Test both orders and an explicit prior hit.
 const triangle=[{x:0,y:0},{x:6,y:0},{x:1,y:4}];
 const int=geom([{outer:triangle,holes:[]}]);
 for(const preload of [null,triangle,null]){
  const test=compare(make(int),phase,{preload,observe:true});
  assert(test.record.value);
  if(phase!=='proposed')assert.equal(test.calls,test.normal);
 }
 if(phase!=='proposed')assert(!tables.source.has(int.polygons));
 console.log(JSON.stringify({phase,first:first.calls,warm:warm.calls,ordinary:warm.normal,end,terrainLimit}));
}
// Interrupt an actual predicate on a never-seen immutable input.
const fresh=geom(),freshProject=make(fresh),q=after.nwPhysicalEditMeter(budget);
const close=after.nwBeginInfrastructureStructure(q);
try{
 after.nwTerrainModel.landMeter(q,true,label,root);
 assert.throws(()=>after.observeAcceleration(()=>after.nwValidateGeometry(freshProject,q),{
  fault(k){if(k==='polygon-check')throw Error('polygon interruption')}
 }),/polygon interruption/);
 assert(!after.nwLabelPolygons.proposed.source.has(fresh.polygons));
}finally{close()}
assert(compare(freshProject,'proposed',{observe:true}).calls>0);
console.log(JSON.stringify({pass:true,checks,boundaries,refusals}));
