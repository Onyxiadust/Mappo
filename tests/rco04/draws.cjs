// Check traversal order as well as output. Capture each keyed draw *after*
// the real function runs. Identical placements alone could hide extra calls.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {base,opened,history,sha,writeNew}=require('../rco01/common.cjs');
const {readEditor}=require('./compare-adapter.cjs');
const {generatedLabels}=require('./stages-cases.cjs');
const names=['nwRenderPlan','nwPngScene','nwScatterPresentation','yardModel',
 'decorationContext','nwDiversityWord','nwWorldBuildings'];
const digest=x=>sha(JSON.stringify(x));

function trace(input,profile){
 const groups=new Map();
 let active;
 const api=readEditor(input,names,profile,(args,value)=>{
  if(active)active.push([...args,value]);
 });
 function record(name,fn){
  assert(!groups.has(name));
  const calls=[];
  active=calls;
  const result=fn();
  active=null;
  groups.set(name,{calls,result});
  return calls;
 }
 const examples=JSON.parse(opened(join(base,'tests/rrs/maps.json')).bytes);
 for(const stage of ['RDA-12E','RDA-12J']){
  const row=examples.find(e=>e.stage===stage);
  const fixture=opened(join(base,'tests/rrs/fixtures',row.file));
  assert.equal(fixture.sha256,row.sha256);
  const document=JSON.parse(fixture.bytes);
  const scene=api.nwPngScene({document,plan:api.nwRenderPlan(document.project),revision:1});
  const scatter=api.nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances;
  const {plan,project,appearance}=scene;
  const variants=stage==='RDA-12E'?[['harvest',appearance]]:[
   ['trails',appearance],
   ['reduced',{...appearance,decorationDensity:25}],
   ['erased',{...appearance,landscapeEdited:true}],
   ['zero',{...appearance,decorationDensity:0}]
  ];
  for(const [name,settings] of variants){
   const calls=record(name,()=>{
    const model=api.yardModel(plan,project,scene.scatter,scatter,settings);
    return [...model.lots].map(([id,lot])=>[id,lot.rows]);
   });
   if(name==='zero')assert.equal(calls.length,0);
   else assert(calls.length>0,name+' did not run the placement survey');
   if(name==='erased')assert(!calls.some(([,layer,k])=>layer==='parcels'&&
    ['field','street','wild','edge','woods','remnant'].includes(k.split(':')[0])));
  }
 }
 // A generic workshop uses a seeded specialty. Named trades bypass this draw.
 record('specialty',()=>{
  const entities=['Workshop','Potter','Workshop'].map((label,i)=>({
   id:'entity:test:'+(i+1),kind:'building',payload:{label}
  }));
  const context=api.decorationContext({world:{entities,relations:[]}},{});
  return entities.map(e=>context.role(e.id));
 });
 for(const district of ['Workshop','Highland']){
  record(district,()=>generatedLabels(api,district,true));
 }
 return groups;
}

const [directory,candidate,expected,output]=process.argv.slice(2);
assert.equal(process.argv.length,6,'draws.cjs rrs-history-dir candidate.html independent-sha256 new.json');
const step=history().find(s=>s.stage==='RDA-12J');
const path=join(directory,'MappoStudio-'+step.stage+'.html');
const ref=opened(path),direct=opened(candidate);
assert.equal(ref.sha256,step.sha256);
assert.equal(direct.sha256,expected);
assert.notEqual(ref.id,direct.id);
const left=trace(ref,false),right=trace(direct,true);
assert.deepEqual([...left.keys()],[...right.keys()]);
const report={candidate:expected,reference:ref.sha256,draws:0,byPurpose:{},cases:{}};
for(const [name,{calls,result}] of left){
 const other=right.get(name);
 assert.equal(other.calls.length,calls.length,name+' draw count');
 for(const [i,draw] of calls.entries()){
  assert.deepEqual(other.calls[i],draw,name+' draw '+i);
  const [,layer,key]=draw;
  const purpose=layer+'/'+key.split(':')[0];
  report.byPurpose[purpose]=(report.byPurpose[purpose]??0)+1;
 }
 assert.deepEqual(other.result,result,name+' seeded output');
 report.draws+=calls.length;
 report.cases[name]={count:calls.length,sequence:digest(calls),result:digest(result)};
 console.log('PASS',name,calls.length,'ordered seeded calls and outputs');
}
for(const key of ['yard','craft','street','wild','field','remnant','woods','edge']){
 assert(report.byPurpose['parcels/'+key]>0,'No coverage of '+key);
}
for(const key of ['craft','garrison'])assert(report.byPurpose['buildings/'+key]>0);
for(const [file,input] of [[path,ref],[candidate,direct]])assert.equal(opened(file).sha256,input.sha256);
report.passed=true;
writeNew(output,report);
console.log('PASS',report.draws,'draws across',left.size,'scenarios');
