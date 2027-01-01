// RGEO-15. Each shard takes one fixed request from each of ten strata.
// A separate process per request makes a hard timeout observable.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {nwMountainWorld} from '../../src/native/mountains.js';
import {nwStudioDefaults,nwStudioTown,nwLivingStreetDefaults,nwMetropolisDefaults} from '../../src/native/preview-generation.js';
import {nwEarthDefaults} from '../../src/native/river-town.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwWorldCapacity} from '../../src/native/engine/world-structure.js';
import {NW_ARCHITECT_DEFAULTS} from '../../src/native/architecture-rules.js';

const groups=['Flat','Hills','Valleys','Summits','Multilevel','Rivers','Coasts','Canyon-Basin','Regional','Extreme'];
function request(g,i){
 const n=g*100+i,seed=Math.imul(0x9e3779b1,n+1)>>>0,name=groups[g]+' '+(i+1);
 if([2,3,4,7].includes(g)){
  const current=g===4&&i%5===0;
  const t=nwStudioDefaults(),landscape=g===7?{...nwEarthDefaults(),formation:i%2?'basin':'canyon',peaks:3+i%4}:
   {...(current?nwMetropolisDefaults():nwLivingStreetDefaults()),waterSeed:seed>>>1,
    hillside:[0,0,10,5,35][g],summit:[0,0,0,40,25][g],civicCenter:g===3?'summit':'auto'};
  Object.assign(landscape,{seed,levels:3+i%4,form:g===3?'alpine':'valley',rise:6+i%11});
  return {...t,name,seed,townVersion:1,formatVersion:g===7?22:current?58:45,landscape,settings:{...t.settings,target:24+12*(i%4)}};
 }
 const extreme=g===9,wet=g===5||g===6||extreme,coast=g===6;
 const width=extreme?[240,320,480,6000,640][i%5]:g===8?960:600+80*(i%5);
 const height=extreme?240:Math.round(.82*width);
 const count=extreme?[12,25,8,10,40][i%5]:g===8?8+i%9:2+i%3;
 const form=extreme?'random':g===0?'flat':g===1?'hills':g===5?'plains':'mixed';
 const water={mode:extreme?'mixed':coast?'coast':'rivers',seed:seed>>>1,width:extreme?32:6+i%9,
  count:extreme?12:coast?0:1+i%3,lakes:extreme?8:0,coasts:extreme?4:coast?1+i%2:0,
  shore:['natural','islands','peninsulas'][i%3],density:'exact',locked:false};
 const p={format:'mappo-mountain-preset',formatVersion:28,name,seed,form,width,height,intensity:extreme?'high':'medium',
  roughness:extreme?100:30+i%61,locked:false,baseVersion:wet?17:15,...(wet?{water}:{}),
  regionPlan:{seed,count,pin:null,locked:false,streetSeed:seed>>>2,parcelSeed:seed>>>3,buildingSeed:seed>>>4,
   density:{0:100},architecture:{...NW_ARCHITECT_DEFAULTS,share:35,labels:true}},
  stage:25,wildBase:27,wild:{seed,cover:50+i%41,farms:48}};
 return i%2?p:{...p,formatVersion:29,sculptBase:28,sculpt:{area:100000,height:5,grade:8,water:false,protect:[],groves:{}}};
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
function evaluate(p){
 const town=!!p.landscape,generate=town?nwStudioTown:nwMountainWorld,row={},start=performance.now();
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
  if(town){
   row.target=p.settings.target;
   row.placed=a?.total??buildings.filter(e=>e.payload.functionalClass!=='decorative').length;
   check(row.placed===row.target,'town target');
   if(a){
    row.byLevel={requested:a.requested,placed:a.placed};
    for(const k of ['valley','terrace','summit'])check(a.placed[k]>=a.requested[k],k+' shortage');
    row.linked=a.routes.homes;row.links=a.placed.terrace+a.placed.summit;
    check(row.linked===row.links,'isolated elevated homes');
    if(p.landscape.hillside&&p.landscape.summit)check(new Set(a.districts.filter(d=>d.homes).map(d=>d.height)).size>=2,'single upper level');
   }
  }else{
   const c=s.regionPlan.centers,b=s.buildings,h=s.highways;
   Object.assign(row,{target:p.regionPlan.count,placed:c.length,links:c.length,linked:h.connected,
    empty:b.counts.filter(v=>!v).length,lots:s.parcels.count,homes:b.count-b.rural,rural:b.rural,
    populations:b.counts,waterReport:s.water,wings:b.wings});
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
  row.replay=norm(doc)===norm(decode(generate(JSON.parse(JSON.stringify(p))).bytes));
  if(!row.preserved||!row.replay)throw Error('Archive or replay mismatch');
  row.status=issues.length?'partial':'complete';row.reason=issues.join(', ');
 }catch(e){
  row.status=phase==='generate'&&/no clear|capacity|could not|cannot|no .*fit|not enough|budget|no .*site|no .*ground|no .*route|insufficient/i.test(e.message)?'refused':'invalid';
  row.reason=phase+' / '+e.message.slice(0,300);row.trace=e.stack?.split('\n').slice(1,4);
 }
 row.totalMs=Math.round(performance.now()-start);
 return row;
}
const i=Number(process.argv[2]);
if(!Number.isInteger(i)||i<0||i>99)throw Error('Shard must be 0–99');
if(process.argv[3]!==undefined)process.stdout.write(JSON.stringify(evaluate(request(Number(process.argv[3]),i))));
else{
 const rows=groups.map((group,g)=>{
  const recipe=request(g,i),start=Date.now();
  const run=spawnSync(process.execPath,[process.argv[1],String(i),String(g)],{timeout:180000,maxBuffer:32*1024*1024,encoding:'utf8'});
  const r=run.status===0?JSON.parse(run.stdout):{status:run.error?.code==='ETIMEDOUT'?'timeout':'invalid',reason:String(run.error??run.stderr).slice(0,300),totalMs:Date.now()-start};
  console.log(group,i,r.status,r.reason,r.ms);
  return {id:g*100+i,group,recipe,...r};
 });
 writeFileSync('census-'+i+'.json',JSON.stringify({source:process.env.GITHUB_SHA,rows}));
}
