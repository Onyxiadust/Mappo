// node --expose-internals tests/batch08/world.cjs HTML SHA256 census|markers|water
'use strict';
const assert=require('node:assert/strict');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,mode]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+"return {nwEarthPreset,nwTunedWorld,nwWorldPreset,nwMountainWorld,nwStudioCenter,nwRollLandscape,nwTunedPreset,nwWaterBase,nwLayerPreset,nwGeometryPointLocation,nwFinishStudioSteps,nwLocalStudioSteps,nwSettlementHomes,nwOnMap,nwCheckPaint,nwCheckWorldBox,nwTownDocument,nwCreateStructureMeter,nwCreateEditorHost,decoratedWorld};"+suffix)();
const defaults=()=>({...api.nwEarthPreset(),formatVersion:28,water:{mode:'mixed',count:0,width:12,seed:42,locked:false,lakes:0,coasts:0,density:'moderate',shore:'natural'},baseVersion:17,regionPlan:{architecture:{family:'auto',complexity:75,variety:85,layout:'auto',trade:'auto',share:35,stage:3,profile:'auto',material:'auto',labels:true,charter:null,pack:null},buildingSeed:42,density:{0:100},parcelSeed:42,streetSeed:42,count:0,seed:42,locked:false,pin:null,town:'auto'},stage:25,wildBase:27,wild:{seed:42,cover:75,farms:48}});
const local=(source,kind,entity,options)=>api.nwFinishStudioSteps(api.nwLocalStudioSteps({source,kind,entity,...options})).city;
const meter=api.nwCreateStructureMeter;
const location=(p,polygons)=>api.nwGeometryPointLocation({x:p.x,y:p.y},polygons,meter());
const serial=e=>Number(e.id.split(':').at(-1));
const towns=c=>c.plan.areas.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b));
function check(c){
 const w=api.nwTownDocument(c).project.world,b=c.summary.buildings,p=c.summary.parcels;
 const homes=api.nwSettlementHomes(w,meter()),buildings=w.entities.filter(e=>e.kind==='building');
 assert.equal(b.count,buildings.filter(e=>e.payload.functionalClass==='access-required').length);
 assert.equal(b.wings,buildings.filter(e=>e.payload.functionalClass==='decorative').length);
 assert.equal(b.count+b.wings,buildings.length);
 assert.deepEqual(b.counts,towns(c).map(t=>homes.get(t.id)??0));
 const members=[...c.ownership.members.values()];
 assert.deepEqual(b.totals,towns(c).map(t=>members.filter(id=>id===t.id).length));
 assert.equal(p.count+p.rural,w.entities.filter(e=>e.kind==='parcel').length);
 assert.equal(p.count,p.counts.reduce((a,v)=>a+v,0));
 console.log('Settlement parcels, rural parcels, functional, decorative, homes, buildings',p.count,p.rural,b.count,b.wings,b.counts,b.totals);
}
if(mode==='census'){
 for(const form of ['random','flat','fjords','hills']){
  const p=defaults();
  if(form!=='random')Object.assign(p,{form,width:720,height:560,regionPlan:{...p.regionPlan,count:3}});
  const city=api.nwTunedWorld(p,{}),list=towns(city);
  console.log(form);check(city);
  const settings={density:100,limit:0,type:'auto',name:'',roads:50,commerce:50,farms:50,wealth:50};
  const next=local(city,'settlement',list[0].id,{seed:42,preserve:false,settings});
  check(next);
  if(form==='random'){
   assert.deepEqual([city.summary.parcels.count,city.summary.parcels.rural],[428,3]);
   assert.deepEqual([next.summary.buildings.count,next.summary.buildings.wings],[444,80]);
   const sparse=local(city,'settlement',list[2].id,{seed:42,preserve:true,settings:{...settings,density:0}});
   check(sparse);
   assert.deepEqual([sparse.summary.buildings.counts[2],sparse.summary.buildings.totals[2]],[1,1]);
  }else if(form==='flat')assert.equal(city.summary.parcels.count,180);
 }
}else if(mode==='markers'){
 const city=api.nwTunedWorld(defaults(),{});
 for(const [i,t] of towns(city).entries()){
  const center=city.summary.regionPlan.centers[i],polygons=structuredClone(t.polygons),v=polygons[0].outer[0];
  for(const k of ['x','y'])v[k]=center[k]+(center[k]-v[k])*.12;
  assert.equal(location(center,polygons),'outside');
  const edited=local(city,'town-outline',t.id,{polygons});
  for(const c of [edited,local(edited,'settlement',t.id,{seed:42,preserve:false})]){
   check(c);
   const spot=c.summary.regionPlan.centers[i];
   assert.equal(location(spot,towns(c)[i].polygons),'inside');
   console.log(i+1,spot.x,spot.y,'inside');
  }
  if(!i)for(const [c,homes,total] of [[edited,155,215],[city,165,226]]){
   assert.deepEqual([c.summary.buildings.counts[i],c.summary.buildings.totals[i]],[homes,total]);
  }
 }
 const ring=a=>a.map(([x,y])=>({x,y}));
 for(const poly of [
  {outer:ring([[0,0],[10,0],[10,10],[7,10],[7,2],[3,2],[3,10],[0,10]]),holes:[]},
  {outer:ring([[0,0],[10,0],[10,10],[0,10]]),holes:[ring([[1,1],[1,9],[9,9],[9,1]])]}
 ]){
  const spot=api.nwStudioCenter({x:5,y:5},[poly],{entities:[]});
  assert.equal(location(spot,[poly]),'inside');
 }
}else{
 assert.equal(mode,'water');
 const base={...api.nwEarthPreset(),formatVersion:17,water:{...defaults().water,density:'exact'}};
 const switches={coast:true,lakes:true,rivers:false};
 const wrap=api.nwLayerPreset,read=p=>api.nwWorldPreset(JSON.parse(JSON.stringify(p)));
 const dry=wrap(base,switches);
 for(const preset of [base,defaults(),api.nwTunedPreset(base,{height:5}),{...defaults(),water:base.water}]){
  const wrapped=wrap(preset,switches);
  assert.deepEqual(read(wrapped),wrapped);
  if(preset.water.density==='exact'){
   assert.equal(wrapped.formatVersion,31);
   assert.deepEqual(api.nwWaterBase(wrapped),preset);
   assert.deepEqual(read(api.nwRollLandscape(wrapped,preset.regionPlan?'civilization':'water')).waterLayers,switches);
  }else assert.equal(wrapped,preset);
 }
 const fresh=api.nwMountainWorld(read(dry)),older=api.nwMountainWorld(base);
 assert.deepEqual(fresh.recipe,dry);
 assert.deepEqual(fresh.bands,older.bands);
 assert.deepEqual(fresh.summary,older.summary);
 for(const patch of [{waterBase:31},{waterBase:14},{waterLayers:null},{waterLayers:{...switches,extra:0}},
  {waterLayers:{lakes:true,coast:true}},{waterLayers:{...switches,rivers:'no'}},
  {waterLayers:{...switches,lakes:false}},{water:{...base.water,count:1}},
  {water:{...base.water,mode:'coast'}},{formatVersion:17}])assert.throws(()=>read({...dry,...patch}));
 for(const [mode,layers] of [['coast',{...switches,lakes:false}],['mixed',{...switches,coast:false,rivers:true}],
  ['mixed',{...switches,rivers:true}]]){
  const p=wrap({...base,water:{...base.water,mode}},layers);
  assert.deepEqual(read(p),p);
 }
}
console.log('PASS',mode,pin);
