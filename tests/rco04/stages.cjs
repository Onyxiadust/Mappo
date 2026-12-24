// Test each reconstructed rule at the point it became active. Run the same
// scenarios against the full placement implementation and the direct build.
// Historical outputs are immutable test inputs, never compilation inputs.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {base,opened,history,sha,writeNew}=require('../rco01/common.cjs');
const {readEditor}=require('./compare-adapter.cjs');
const {exercise,generatedLabels,features}=require('./stages-cases.cjs');

const names=[
 'nwRenderPlan','nwPngScene','nwScatterPresentation','nwWorldBuildings','nwDiversityWord',
 'yardModel','freeYard','decorTabs','placementTags','checkPlacementTags','residentialKinds',
 'lifeSizes','validateDecorations','decorationContext','NW_CANVAS_SCHEMA','styledDecoration','yardUpdate'
];
const changes={
 'RDA-12B':{parcel:'pear cherry spruce birch hazel lavender daisy rose firewood well cart dining picnic chair stool barrow toolrack oven coop kennel privy rug hideframe fishnet'},
 'RDA-12C':{square:'townwell inlay',street:'lantern signpost bollard grate notice hitch trough'},
 'RDA-12D':{parcel:'merchant fishrack',square:'bunting'},
 'RDA-12E':{field:'haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow'},
 'RDA-12F':{workshop:'hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel'},
 'RDA-12G':{sacred:'sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial'},
 'RDA-12H':{estate:'throne dais runner brazier colonnade royalsteps archway lionstone royalbasin mirrorpool sundial knothedge parterre lilypond pads koi royalflag'},
 'RDA-12I':{military:'curtain stockade turret bastion lookout gatehouse portcullis barricade beacon pavilion ridgecamp supplycart bullseye sparring shields spears drillshade pennant firepit logseat'},
 'RDA-12J':{landscape:'stump denhole grit ruins rubble antlers ribs bedbundle lostpack',square:'eagle obelisk'}
};
// Fixture counts for the same map with the immediately preceding rules.
// An example's world may differ from the one included in an earlier stage.
const preceding=[null,454,492,539,539,540,540,537,487];
const hash=x=>sha(JSON.stringify(x));
const included=api=>Object.keys(api.placementTags).filter(k=>api.placementTags[k].mode!=='manual');

function catalog(api,step,prior){
 api.checkPlacementTags(api.decorTabs,api.placementTags);
 assert.equal(Object.keys(api.placementTags).length,step.catalog);
 assert.equal(included(api).length,step.autoModes);
 const enabled=[];
 for(const [mode,list] of Object.entries(changes[step.stage]))for(const kind of list.split(' ')){
  assert.equal(api.placementTags[kind].mode,mode,step.stage+' '+kind);
  if(prior)assert.equal(prior.placementTags[kind].mode,'manual');
  enabled.push(kind);
 }
 if(prior){
  const before=included(prior);
  assert.deepEqual(new Set(included(api)),new Set([...before,...enabled]));
  for(const kind of before)assert.equal(api.placementTags[kind].mode,prior.placementTags[kind].mode);
 }else assert.deepEqual(new Set(api.residentialKinds),new Set(enabled));
 return enabled;
}

// Start at the document-to-render-plan boundary. Save admission, editing
// and cross-open are separate tests. No map coordinates are modified here.
function snapshot(api,bytes){
 const document=JSON.parse(bytes);
 const view={document,plan:api.nwRenderPlan(document.project),revision:1};
 const scene=api.nwPngScene(view);
 const scatter=api.nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances;
 const {lots,items}=api.yardModel(scene.plan,scene.project,scene.scatter,scatter,scene.appearance);
 const owners=[...lots].map(([id,lot])=>[id,lot.rows]);
 const free=lots.get(api.freeYard).rows.length;
 const references=new Set();
 for(const {parcelId,index,r} of items){
  assert.deepEqual(r,lots.get(parcelId).rows[index]);
  references.add(parcelId+'/'+index);
 }
 assert.equal(references.size,items.length);
 assert.equal(owners.reduce((s,[id,rows])=>s+rows.length,0),items.length);
 const kinds=features(items.map(i=>i.r));
 for(const k of kinds)assert.notEqual(api.placementTags[k].mode,'manual','Generated a manual-only '+k);
 const sequence=items.map(i=>[i.parcelId,i.index]);
 return {stats:{total:items.length,owned:items.length-free,free,owners:hash(owners),order:hash(sequence)},kinds,owners,sequence};
}

function run(directory,candidate,expected){
 const steps=history().slice(0,9);
 const maps=JSON.parse(opened(join(base,'tests/rrs/maps.json')).bytes).slice(0,9);
 assert.deepEqual(steps.map(s=>s.stage),Object.keys(changes));
 assert.deepEqual(maps.map(r=>r.stage),Object.keys(changes));
 const inputs=[];
 function checked(file,digest) {
  const input=opened(file);
  assert.equal(input.sha256,digest,file);
  inputs.push([file,digest]);
  return input;
 }
 function load(step){
  const input=checked(join(directory,'MappoStudio-'+step.stage+'.html'),step.sha256);
  assert.equal(input.size,step.bytes);
  return readEditor(input,names,false);
 }
 const direct=readEditor(checked(candidate,expected),names,true);
 const final=load(steps.at(-1));
 assert.deepEqual(direct.placementTags,final.placementTags);
 assert.deepEqual(direct.decorTabs,final.decorTabs);
 direct.checkPlacementTags(direct.decorTabs,direct.placementTags);
 const report={candidate:expected,reference:steps.at(-1).sha256,stages:{},cases:0,recovered:0,activated:0};
 let prior=null;
 for(const [i,step] of steps.entries()){
  const {stage}=step,map=maps[i],api=i===8?final:load(step);
  const enabled=catalog(api,step,prior);
  const fixture=checked(join(base,'tests/rrs/fixtures',map.file),map.sha256);
  const current=snapshot(api,fixture.bytes),previous=prior?snapshot(prior,fixture.bytes):null;
  const target=api===final?current:snapshot(final,fixture.bytes);
  const next=snapshot(direct,fixture.bytes);
  assert.equal(current.stats.total,map.original);
  if(previous){
   assert.equal(previous.stats.total,preceding[i]);
   assert(!previous.kinds.some(k=>enabled.includes(k)));
   assert.notEqual(previous.stats.owners,current.stats.owners);
  }
  assert.deepEqual(next.owners,target.owners,stage+' owner IDs, order or rows');
  assert.deepEqual(next.sequence,target.sequence,stage+' render and pick indices');
  const atActivation=exercise(api,stage);
  const complete=api===final?atActivation:exercise(final,stage);
  const actual=exercise(direct,stage);
  assert.deepEqual(actual,complete,stage+' direct implementation changed a focused case');
  const observed=(example,cases)=>{
   const all=new Set([...example.kinds,...features(Object.values(cases).flat())]);
   return enabled.filter(k=>all.has(k));
  };
  const then=observed(current,atActivation),now=observed(next,actual);
  if(prior){
   assert.deepEqual(then,enabled,stage+' initial coverage');
   assert.deepEqual(now,enabled,stage+' migrated coverage');
   report.recovered++;
   report.activated+=enabled.length;
  }else {
   // Additional rotated-lot tests cover the remaining residential choices.
   assert(then.length>=12&&now.length>=12);
  }
  const evidence={sha256:step.sha256,map:map.file,fixture:map.sha256,modes:step.autoModes,enabled,
    before:previous?.stats??null,after:current.stats,direct:next.stats,
    observedAtActivation:then,observedDirect:now,
    scenarios:Object.entries(actual).map(([name,rows])=>({name,count:rows.length,
     activated:hash(atActivation[name]),direct:hash(rows)}))};
  if(stage==='RDA-12F'||stage==='RDA-12I'){
   const district=stage==='RDA-12F'?'Workshop':'Highland';
   const earlier=generatedLabels(prior,district,false),added=generatedLabels(api,district,true);
   assert.deepEqual(added,generatedLabels(final,district,true));
   assert.deepEqual(added,generatedLabels(direct,district,true));
   evidence.labelProbe={district,sites:600,existing:earlier.length,added:added.length-earlier.length,sha256:hash(added)};
  }
  report.cases+=evidence.scenarios.length;
  report.stages[stage]=evidence;
  console.log('PASS',stage,map.file,previous?.stats.total??'baseline','->',current.stats.total,
   'direct',next.stats.total,'focused scenarios',evidence.scenarios.length);
  prior=api;
 }
 assert.equal(report.recovered,8);
 assert.equal(report.activated,101);
 for(const [file,digest] of inputs)assert.equal(opened(file).sha256,digest);
 report.passed=true;
 return report;
}

if(require.main===module){
 const [directory,candidate,expected,output]=process.argv.slice(2);
 assert.equal(process.argv.length,6,'stages.cjs rrs-history-dir candidate.html independent-sha256 new.json');
 writeNew(output,run(directory,candidate,expected));
}
