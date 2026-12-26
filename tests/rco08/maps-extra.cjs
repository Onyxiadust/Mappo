// Exercise trusted, hash-checked editor hosts through their existing test adapter.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {base,opened,sha,writeNew,reference}=require('../rco01/common.cjs');
const {readEditor}=require('../rco04/compare-adapter.cjs');
const {edit,settlements}=require('./maps-edit.cjs');

// Both the full suite and this standalone probe use the reviewed checkout's
// checkpoint. Neither the preview nor its adjacent receipt sets the expected hash.
const checkpoint=JSON.parse(opened(join(base,'docs/development/checkpoints/royal-consolidation-08-v1.json')).bytes);
assert.equal(checkpoint.milestone,'RCO-08');
assert.equal(checkpoint.historical.sha256,reference);
const current=require('../../scripts/development/current-preview.cjs').currentPreview().reference;
const candidate=current.sha256;
assert.match(candidate,/^[0-9a-f]{64}$/);
const names=['nwCreateEditorHost','nwStudioOwners','nwStudioReshapeSettlement',
 'decoratedWorld','nwPngScene','nwScatterPresentation','yardModel','freeYard'];
const digest=value=>sha(JSON.stringify(value));
const unpack=bytes=>{
 const {savedAt,...document}=JSON.parse(Buffer.from(bytes));
 return document;
};

function create(api){
 let serial=0;
 return api.nwCreateEditorHost({
  now:()=> '2026-01-01T00:00:00.000Z',
  entropy:()=> (++serial).toString(16).padStart(32,'0')
 });
}

function run(api,peer){
 let crossOpens=0;
 function crossOpen(bytes){
  const other=create(peer),local=create(api);
  local.open(bytes);
  other.open(bytes);
  assert.deepEqual(other.view().plan,local.view().plan);
  assert.deepEqual(other.view().document,local.view().document);
  assert.deepEqual(unpack(other.save()),unpack(bytes));
  crossOpens++;
  return other;
 }
 function generate(recipe){
  const host=create(api);
  host.generate(recipe);
  return host;
 }
 const rows=[];
 let movement,administration;
 for(const [preset,seed] of [['small',42],['small',43],['medium',314159]]){
  const recipe={name:'Riverford',preset,seed,mode:'city'};
  const host=generate(recipe),bytes=host.save();
  const view=host.view(),{project}=view.document;
  assert.equal(project.schemaVersion,12);
  assert.deepEqual(bytes,generate(recipe).save(),'Seed replay');
  const reopened=digest(crossOpen(bytes).view().plan);
  const owners=api.nwStudioOwners(project.world);
  const buildings=project.world.entities.filter(e=>e.kind==='building');
  assert(buildings.length>0);
  assert.deepEqual([...owners.members.keys()],buildings.map(e=>e.id));
  const densities=[];
  let decorated;
  for(const density of [0,35,100]){
   decorated=api.decoratedWorld(bytes,density);
   const accepted=create(api);
   accepted.open(decorated);
   const scene=api.nwPngScene(accepted.view());
   assert.equal(scene.appearance.decorationDensity,density);
   assert.deepEqual(scene.project,unpack(bytes).project);
   const scatter=api.nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances;
   const frame=api.yardModel(scene.plan,scene.project,scene.scatter,scatter,scene.appearance);
   const free=frame.lots.get(api.freeYard).rows.length;
   const count=frame.items.length;
   if(!density)assert.equal(count,0);
   else assert(count>densities.at(-1).count);
   const saved=accepted.save();
   assert.deepEqual(crossOpen(saved).view().document,accepted.view().document);
   densities.push({density,count,free,document:sha(saved),
    order:digest(frame.items),placements:digest([...frame.lots].map(([key,lot])=>[key,lot.rows]))});
  }
  rows.push({recipe,document:sha(bytes),accepted:digest(view.document),geometry:digest(view.plan),reopened,buildings:buildings.length,
   assignments:digest([...owners.members]),densities});
  if(seed===42){
   administration=settlements(api,host,crossOpen);
   movement=edit(host,recipe,crossOpen,decorated);
  }
 }
 assert.notEqual(rows[0].geometry,rows[1].geometry);
 return {rows,administration,movement,crossOpens};
}

function main(){
 const [file,preview,expected,out]=process.argv.slice(2);
 assert.equal(process.argv.length,6);
 const left=opened(file),right=opened(preview);
 assert.notEqual(left.id,right.id);
 assert.equal(left.sha256,reference);
 assert.equal(expected,candidate);
 assert.equal(right.sha256,candidate);
 const original=readEditor(left,names,false),direct=readEditor(right,names,true);
 const baseline=run(original,direct),actual=run(direct,original);
 assert.deepEqual(actual,baseline);
 assert.equal(opened(file).sha256,reference);
 assert.equal(opened(preview).sha256,candidate);
 const summary={seeds:actual.rows.length,densities:actual.rows.flatMap(r=>r.densities).length,
  crossOpens:actual.crossOpens+baseline.crossOpens,rejections:Object.keys(actual.movement.archives).length};
 writeNew(out,{passed:true,reference,candidate,summary,...actual});
 console.log('PASS',JSON.stringify(summary));
}
if(require.main===module)main();
module.exports={candidate};
