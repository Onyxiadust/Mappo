import {nwJoinWoodlands} from '../../src/native/wild-country.js';
import assert from "node:assert/strict";
import {nwGuildStudio,nwMetropolisDefaults,nwCurrentTownContract} from "../../src/native/preview-generation.js";
// Current World only. Five cases per worker, with independent seed streams.
// A separate process per request makes a hard timeout observable.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {nwPlanningGround} from '../../src/native/planning-ground.js';
import {nwWorldPreset,nwMountainWorld} from '../../src/native/mountains.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwGeometryPolygonsContact,nwGeometryWorldPolygons} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter,nwWorldCapacity} from '../../src/native/engine/world-structure.js';
import {NW_ARCHITECT_DEFAULTS} from '../../src/native/architecture-rules.js';

const groups=['Flat','Plains','Hills','Mountains','Plateaus','Rivers','Lakes','Coasts','Regional','Stress'];
function request(g,i){
 const n=g*100+i,key=j=>Math.imul(0x9e3779b1,0xeaddcf4f+n+1000*j)>>>0;
 const seed=key(0),name=groups[g]+' '+(i+1),stress=g===9;
 const [width,height]=stress?[[360,280],[720,560],[1600,480],[1200,960],[2000,1600]][i%5]:
  g===8?[2000,1600]:[[720,560],[900,720],[1200,960],[1440,1120]][i%4];
 const form=['flat','plains','hills','mountains','plateaus','mixed','mixed','mixed','random','random'][g];
 const mode=['rivers','lakes','coast'][g-5]??'mixed';
 const water={mode,seed:key(1),width:stress?24:6+i%10,
  count:stress?6:g===5?1+i%3:0,lakes:stress?4:g===6?1+i%4:0,coasts:stress?2:g===7?1+i%2:0,
  shore:['natural','islands','peninsulas'][i%3],density:mode==='mixed'&&!stress?'moderate':'exact',locked:false};
 return {format:'mappo-mountain-preset',formatVersion:29,name,seed,form,width,height,intensity:stress?'high':['low','medium','high'][i%3],
  roughness:stress?100:30+i%61,locked:false,baseVersion:17,water,
  regionPlan:{town:'auto',seed:key(2),count:stress?20:g===8?8+i%9:0,pin:null,locked:false,streetSeed:key(3),parcelSeed:key(4),buildingSeed:key(5),
   density:{0:100},architecture:{...NW_ARCHITECT_DEFAULTS,share:35,labels:true}},
  stage:25,wildBase:27,wild:{seed:key(6),cover:50+i%41,farms:48},
  sculptBase:28,sculpt:{area:100000,height:5,grade:8,water:false,protect:[],groves:{}}};
}
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const core=({project,canvas,palette,scatter})=>[project,canvas,palette,scatter];
const decode=b=>JSON.parse(new TextDecoder().decode(b));
function visual(plan){
 const point=p=>[Math.round(p.x*2),-Math.round(p.y*2)];
 const layers=[[],[],[],[]];
 for(const a of plan.areas){
  const k={terrainBand:0,waterBody:1,building:3}[a.kind];
  if(k!==undefined)for(const p of a.polygons)layers[k].push([p.outer,...p.holes].map(r=>r.map(point)));
 }
 for(const r of plan.roads)layers[2].push(r.points.map(point));
 return layers;
}
// Independent road graph. Detached paths are excluded.
function components(entities){
 const parents=new Map();
 function root(id){
  if(!parents.has(id))parents.set(id,id);
  while(parents.get(id)!==id)id=parents.get(id);
  return id;
 }
 for(const e of entities)if(e.kind==='road'){
  const {startId,endId}=e.payload;
  if(!startId||!endId)throw Error('Missing road endpoint');
  parents.set(root(startId),root(endId));
 }
 return new Set([...parents.keys()].map(root)).size;
}
function occupation(world){
 const ground=nwPlanningGround(world),edges=new Map(),access=new Map(),road=new Map();
 const parents=new Set(ground.bands.map(e=>e.payload.parentId));
 for(const e of world.entities)if(e.kind==='road'){
  const {startId:a,endId:b}=e.payload;
  for(const [u,v] of [[a,b],[b,a]]){
   if(!edges.has(u))edges.set(u,[]);
   edges.get(u).push(v);
  }
  road.set(e.id,a);
 }
 for(const r of world.relations)if(['access-binding','connection'].includes(r.kind))access.set(r.sourceId,r.targetId);
 const seen=new Set();
 let main=new Set();
 for(const id of edges.keys())if(!seen.has(id)){
  const queue=[id];seen.add(id);
  for(const n of queue)for(const v of edges.get(n))if(!seen.has(v)){seen.add(v);queue.push(v);}
  if(queue.length>main.size)main=new Set(queue);
 }
 let homes=0,high=0,top=0,linkedHigh=0,linkedHomes=0,highest=0,labels=0;
 const occupied=new Set();
 for(const e of world.entities)if(e.kind==='building'){
  if(e.payload.label)labels++;
  if(e.payload.functionalClass!=='access-required')continue;
  const {x,y}=e.geometry.transform,surface=ground.at({x,y});
  const linked=main.has(road.get(access.get(access.get(e.id))));
  homes++;if(linked)linkedHomes++;
  if(surface.heightMm>0){
   high++;if(linked)linkedHigh++;
   occupied.add(surface.bandId);
   if(!parents.has(surface.bandId))top++;
   highest=Math.max(highest,surface.heightMm/1000);
  }
 }
 return {functional:homes,linkedHomes,high,top,linkedHigh,highest,labels,occupied:occupied.size};
}
function evaluate(p){
 const generate=q=>nwMountainWorld(nwWorldPreset(q)),row={},start=performance.now();
 let phase='generate';
 try{
  const city=generate(p);row.ms=Math.round(performance.now()-start);
  phase='inspect';
  const doc=decode(city.bytes),world=doc.project.world,limits=nwWorldCapacity(world),s=city.summary,a=city.settlers;
  const entities=world.entities,buildings=entities.filter(e=>e.kind==='building'),vis=visual(city.plan);
  const issues=[],check=(ok,label)=>{if(!ok)issues.push(label);};
  Object.assign(row,{entities:entities.length,relations:world.relations.length,limits,bytes:city.bytes.length,
   components:components(entities),buildings:buildings.length,roads:city.plan.roads.length,bands:vis[0].length,water:vis[1].length,
   shape:hash(vis),terrain:hash(vis.slice(0,2)),vis});
  check(row.components===1,'split road network');
  check(row.roads>0&&row.buildings>0,'empty development');
  {
   const {cores,fallback,upper,finish,infill}=s.towns;
   Object.assign(row,occupation(world),{cores:cores.length,reduced:cores.filter(c=>c.target<c.requested).length,
    fallback,upper,finish,infill,requestedHomes:cores.reduce((n,c)=>n+c.requested,0)});
   check(row.linkedHomes===row.functional,'functional home off main network');
   check(row.linkedHigh===row.high,'upper home off main network');
   const c=s.regionPlan.centers,b=s.buildings,h=s.highways;
   // Audit actual ownership independently of the planner's totals.
   const vacant=new Map(entities.filter(e=>e.kind==='settlement').map(e=>[e.id,e.geometry.polygons]));
   check(vacant.size===c.length,'missing settlement records');
   check([...vacant.values()].every(parts=>parts.every(part=>part.outer.length<=16)),'settlement vertex limit');
   const parent=new Map(world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
   for(const house of buildings)if(house.payload.functionalClass==='access-required'){
    let id=house.id;
    while(parent.has(id)){
     id=parent.get(id);
     if(vacant.has(id)){
      const m=nwCreateStructureMeter();
      if(nwGeometryPolygonsContact(nwGeometryWorldPolygons(house,m),vacant.get(id),m))vacant.delete(id);
      break;
     }
    }
   }
   check(!vacant.size,'settlement without a functional building');
   Object.assign(row,{target:s.regionPlan.requested,heights:c.map(v=>v.height),compounds:b.compounds,estates:b.estates,signs:b.signs,placed:c.length,links:c.length,linked:h.connected,
    approaches:h.approaches??0,empty:b.counts.filter(v=>!v).length,lots:s.parcels.count,homes:b.count-b.rural,rural:b.rural,
    recovered:b.recovered??0,replannedFrom:s.parcels.replannedFrom??0,
    area:c.map(v=>Math.abs(v.outer.reduce((n,q,i,a)=>n+q.x*a[(i+1)%a.length].y-q.y*a[(i+1)%a.length].x,0))/2),
    populations:b.counts,waterReport:s.water,wings:b.wings});
   row.wild=s.wild;
   if(p.regionPlan.town==='living')row.identities=c.map(({identity,satellite,x,y,width},i)=>({
    identity,satellite,x,y,width,...b.civilization[i]
   }));
   if(['divide','watershed','fjords'].includes(p.form)){
    row.islets=city.plan.areas.filter(a=>a.waterKind==='ocean').reduce((n,a)=>n+a.polygons[0].holes.length,0);
    row.falls=city.plan.areas.reduce((n,a)=>n+(a.falls?.length??0),0);
    row.tributaries=entities.filter(e=>e.kind==='waterBody'&&e.payload.name.startsWith('Tributary ')).length;
   }
   check(row.target===row.placed,'settlement shortage');check(row.links===row.linked,'isolated centers');
   check(!row.empty,'empty centers');check(row.homes===row.lots,'unbuilt lots');
   check(s.parcels.count===s.parcels.available&&b.count===b.available,'capacity shortfall');
   if(p.water)for(const [k,n] of Object.entries(s.water.requested))check(s.water.counts[k]>=n,k+' shortage');
   if(p.form==='hills')check(row.bands>0,'absent hills');
  }
  phase='archive';
  const host=nwCreateEditorHost();host.open(city.bytes);
  const saved=host.save(),again=nwCreateEditorHost();again.open(saved);
  row.preserved=hash(core(doc))===hash(core(again.view().document));
  phase='replay';
  const norm=d=>hash(JSON.stringify(core(d)).replace(/[0-9a-f]{32}/g,'namespace'));
  const replay=generate(JSON.parse(JSON.stringify(p)));
  row.replay=norm(doc)===norm(decode(replay.bytes));
  if(!row.replay){
   row.secondShape=hash(visual(replay.plan));
   row.secondLots=replay.summary.parcels.count;
   row.secondReplannedFrom=replay.summary.parcels.replannedFrom??0;
  }
  if(!row.preserved)throw Error('Archive changed on reopening');
  if(!row.replay)throw Error('Replay mismatch: '+row.lots+' lots vs '+row.secondLots);
  row.status=issues.length?'partial':'complete';row.reason=issues.join(', ');
 }catch(e){
  row.status=phase==='generate'&&/no clear|capacity|could not|cannot|no .*fit|not enough|budget|no .*site|no .*ground|no .*route|insufficient/i.test(e.message)?'refused':'invalid';
  row.reason=phase+' / '+e.message.slice(0,300);row.trace=e.stack?.split('\n').slice(1,4);
 }
 row.totalMs=Math.round(performance.now()-start);
 return row;
}
if(process.argv[2]==='relief'){
 const form=process.argv[3],seed=Number(process.argv[4]);
 const base=request(0,seed);
 const {width,height,intensity,roughness,locked,format,name}=base;
 const land={width,height,intensity,roughness,locked,format,name,seed,form,formatVersion:15};
 const dry=nwMountainWorld(land);
 assert(dry.bands.length&&dry.bands.some(b=>b.parent!==null));
 const water={...base.water,mode:'mixed',density:'exact',shore:'archipelago',width:6,coasts:1,count:3,lakes:1};
 const wet=nwMountainWorld({...land,formatVersion:17,water});
 assert.deepEqual(wet.bands,dry.bands);
 assert(wet.plan.areas.some(a=>a.waterKind==='ocean'&&a.polygons[0].holes.length>=2));
 assert.equal(wet.summary.water.counts.river,3);
 const reroll=nwMountainWorld({...land,formatVersion:17,water:{...water,seed:(water.seed^1)>>>0}});
 assert.deepEqual(reroll.bands,dry.bands);
 assert.notDeepEqual(visual(wet.plan)[1],visual(reroll.plan)[1]);
 console.log(form,seed,dry.bands.length,wet.summary.water.counts);
 process.exit(0);
}
const livingForms=['divide','watershed','fjords','plains'];
function livingRequest(key){
 const i=livingForms.indexOf(key);
 const p=request(0,4);
 Object.assign(p,{name:'Living '+key,seed:42,width:1200,height:960,form:key,roughness:55});
 Object.assign(p.water,{seed:42,width:9,count:5,lakes:2,coasts:2,shore:'archipelago',density:'exact'});
 p.regionPlan.count=i===3?7:3;
 p.regionPlan.town='living';
 p.wild.cover=90;
 return p;
}
if(process.argv[2]==='living'){
 // Five neighboring stands measured from the owner's example.
 const size=5,cols=80,rows=80;
 const sites=Array.from({length:cols*rows},()=>({patch:1}));
 const plots=[[93,52,31],[227,58,34],[148,138,64],[233,195,20],[90,276,52]].map(([x,y,r],i)=>{
  x-=155;y-=183;
  const outer=Array.from({length:12},(_,j)=>({x:x+r*Math.cos(j*Math.PI/6),y:y+r*Math.sin(j*Math.PI/6)}));
  return {kind:'wood',patch:1,x,y,r,source:{key:'w'+i},paint:[{shape:{polygons:[{outer,holes:[]}]}}]};
 });
 const join=()=>nwJoinWoodlands(plots,{size,cols,rows,sites});
 const forest=join();
 assert.equal(forest.length,1);
 assert.equal(forest[0].merged,4);
 assert.equal(forest[0].paint[0].shape,forest[0].source.operations[0].shape);
 assert.deepEqual(join(),forest);
 sites.fill(null,48*cols,49*cols);
 assert.equal(join().length,2);
 const key=process.argv[3],i=livingForms.indexOf(key);
 assert(i>=0);
 const p=livingRequest(key);
 const r=evaluate(p);
 console.log(key,r.status,r.reason,r.identities,r.wild,r.homes,r.rural,r.trace);
 assert.equal(r.status,'complete');
 assert(r.wild.merged>0&&r.preserved&&r.replay&&r.identities.every(c=>c.identity));
 if(key==='plains'){
  assert.equal(new Set(r.identities.map(c=>c.identity)).size,4);
  assert(r.identities.some(c=>c.satellite)&&r.rural>0);
 }
 writeFileSync('living-'+key+'.json',JSON.stringify({source:process.env.GITHUB_SHA,rows:[{id:1008+i,group:'Living',recipe:p,...r}]}));
 process.exit(0);
}
if(process.argv[2]==='natural'){
 const key=process.argv[3],forms=['divide','watershed','fjords'],i=forms.indexOf(key);
 assert(i>=0);
 const p=request(0,4);
 Object.assign(p,{name:['Alpine divide','Wooded watershed','Fjord highlands'][i],seed:42,width:1200,height:960,form:key,roughness:55});
 Object.assign(p.water,{seed:42,width:9,count:5,lakes:2,coasts:2,shore:'archipelago',density:'exact'});
 p.regionPlan.count=3;
 p.wild.cover=90;
 const r=evaluate(p);
 console.log(key,r.status,r.reason,r.bands,r.falls,r.tributaries,r.islets,r.wild,r.homes);
 assert.equal(r.status,'complete');
 assert(r.bands>1&&r.falls>0&&r.tributaries>0&&r.islets>=4);
 assert(r.wild.instances>0&&r.preserved&&r.replay);
 writeFileSync('natural-'+key+'.json',JSON.stringify({source:process.env.GITHUB_SHA,rows:[{id:1005+i,group:'Natural',recipe:p,...r}]}));
 process.exit(0);
}
if(process.argv[2]==='hamlet'){
 const key=process.argv[3],p=request(9,Number(key));
 const original=JSON.stringify(p),r=evaluate(p);
 assert.equal(JSON.stringify(p),original);
 console.log(key,r.status,r.reason,r.approaches,r.homes,r.waterReport);
 assert(r.replay&&r.preserved&&r.homes===r.lots&&r.placed===20&&!r.empty);
 assert.equal(r.waterReport.counts.river,6);
 if(key==='0'||key==='15'){
  assert.equal(r.status,'complete');
  assert(r.approaches>0);
  assert.equal(r.linkedHomes,r.functional);
  assert.equal(r.linkedHigh,r.high);
 }
 process.exit(0);
}
if(process.argv[2]==='frontier'){
 const key=process.argv[3],forms=['valleys','canyons','basins','ridges','frontier'];
 const p=request(0,4);
 p.width=1200;p.height=960;p.regionPlan.count=2;
 if(key==='density'){
  p.regionPlan.count=1;
  const full=evaluate(p);
  p.regionPlan.density[0]=35;
  const sparse=evaluate(p);
  console.log(full.area,sparse.area,full.homes,sparse.homes);
  assert.equal(full.terrain,sparse.terrain);
  assert(full.preserved&&sparse.preserved&&full.replay&&sparse.replay);
  assert.deepEqual(sparse.area,full.area);
  assert(sparse.homes<full.homes&&sparse.homes>0);
 }else{
  assert(forms.includes(key));p.form=key;
  const r=evaluate(p);
  console.log(key,r.status,r.reason,r.bands,r.homes,r.empty,r.recovered);
  assert(r.replay&&r.preserved&&r.bands>0&&r.homes>0&&r.homes===r.lots&&!r.empty);
  writeFileSync('frontier-'+key+'.json',JSON.stringify({source:process.env.GITHUB_SHA,rows:[{id:1000+forms.indexOf(key),group:'Frontier',recipe:p,...r}]}));
 }
 process.exit(0);
}
if(process.argv[2]==='minimum'){
 const key=process.argv[3],landscape=livingForms.includes(key);
 const p=landscape?livingRequest(key):request(0,4);
 if(!landscape)p.regionPlan.count=2;
 p.regionPlan.density=key==='mixed'?{0:100,1:0,2:1}:{0:0};
 if(key==='living')p.regionPlan.town='living';
 if(key==='frontage')delete p.regionPlan.town;
 const city=nwMountainWorld(p),host=nwCreateEditorHost();
 host.open(city.bytes);
 const world=host.view().document.project.world;
 const homes=world.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required');
 const owners=new Map(world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r]));
 const towns=world.entities.filter(e=>e.kind==='settlement');
 assert.equal(towns.length,p.regionPlan.count);
 for(const t of towns){
  const residents=homes.filter(h=>{
   let id=h.id;
   while(owners.has(id))id=owners.get(id).targetId;
   const m=nwCreateStructureMeter();
   return id===t.id&&nwGeometryPolygonsContact(nwGeometryWorldPolygons(h,m),t.geometry.polygons,m);
  });
  assert(residents.length>0);
  if(key!=='mixed')assert.equal(residents.length,1);
  if(residents.length===1){
   const targetId=residents[0].id,relationId=owners.get(targetId).id;
   if(key==='frontage')assert.throws(()=>host.previewClearance({operation:'retire',targetId}),/at least one functional building/);
   assert.throws(()=>host.previewLand({operation:'admin-detach',relationId}),/at least one functional building/);
   assert.deepEqual(host.view().document.project.world,world);
  }
 }
 const again=nwCreateEditorHost();again.open(host.save());
 assert.deepEqual(again.view().document.project.world,world);
 console.log(key,city.summary.buildings.counts);
 process.exit(0);
}
if(process.argv[2]==='town'){
 const key=process.argv[3],p=request(key==='mountains'?3:0,0);
 if(key==='connection'){
  const r=evaluate(request(3,11));
  assert.equal(r.components,1);assert.equal(r.linkedHomes,r.functional);
  assert(r.replay&&r.preserved&&r.infill.count>0);
 }else if(key==='mountains'){
  const r=evaluate(p);
  assert.equal(r.preserved,true);assert.equal(r.replay,true);
  assert(r.high>0&&r.high===r.linkedHigh&&r.upper.ramps>0);
 }else{
  const pack={format:'mappo-generation-pack',formatVersion:1,name:'Harbor Guild',forms:[{id:'harbor-house',title:'Harbor house',hint:'Two rear wings.',fit:'outline',outline:[[0,0],[1,0],[1,.64],[.7,.64],[.7,1],[.22,1],[.22,.76],[0,.76]]}],presets:[{name:'Harbor',settings:{},places:[]}]};
  let town=nwCurrentTownContract().presets[key==='plaza'?'trade':'village'];
  if(key==='plaza')town.settings.target=24;
  if(key==='outline'){
   const base=nwGuildStudio(pack).start('guild0');
   town={...base,townVersion:base.formatVersion,formatVersion:58,landscape:nwMetropolisDefaults()};
   Object.assign(town.settings,{form:'harbor-house',target:24});
  }
  town.labels=true;
  p.regionPlan.town=town;
  const original=JSON.stringify(p);
  const r=evaluate(p);
  assert.equal(JSON.stringify(p),original);
  assert.equal(r.cores,1,JSON.stringify(r.fallback));
  assert(r.preserved&&r.replay&&r.wings&&r.linkedHomes===town.settings.target);
  if(key!=='outline')assert(r.labels);
  if(key==='plaza'||key==='outline'){
   const doc=decode(nwMountainWorld(p).bytes);
   if(key==='plaza')assert(doc.scatter.sources.some(s=>s.operations.some(o=>o.shape.kind==='stroke')));
   else assert(doc.project.world.entities.some(e=>e.kind==='building'&&e.payload.functionalClass==='access-required'&&e.geometry.polygons[0].outer.length===8));
  }
  const changed=structuredClone(p);changed.regionPlan.town.formatVersion=57;
  assert.throws(()=>nwWorldPreset(changed));
  changed.regionPlan.town=town;changed.regionPlan.density[0]=0;
  const minimum=evaluate(changed);
  assert(minimum.preserved&&minimum.replay&&minimum.homes>=minimum.placed&&!minimum.empty,minimum.reason);
 }
 process.exit(0);
}
const shard=Number(process.argv[2]),i=shard%100;
if(!Number.isInteger(shard)||shard<0||shard>199)throw Error('Shard must be 0–199');
if(process.argv[3]!==undefined)process.stdout.write(JSON.stringify(evaluate(request(Number(process.argv[3]),i))));
else{
 const rows=groups.slice(shard<100?0:5,shard<100?5:10).map(group=>{
  const g=groups.indexOf(group);
  const recipe=request(g,i),start=Date.now();
  const run=spawnSync(process.execPath,[process.argv[1],String(i),String(g)],{timeout:180000,maxBuffer:32*1024*1024,encoding:'utf8'});
  const r=run.status===0?JSON.parse(run.stdout):{status:run.error?.code==='ETIMEDOUT'?'timeout':'invalid',reason:String(run.error??run.stderr).slice(0,300),totalMs:Date.now()-start};
  console.log(group,i,r.status,r.reason,r.ms);
  return {id:g*100+i,group,recipe,...r};
 });
 writeFileSync('census-'+shard+'.json',JSON.stringify({source:process.env.GITHUB_SHA,rows}));
}
