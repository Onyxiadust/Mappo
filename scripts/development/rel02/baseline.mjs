// Fixed World cases from current-world-census.mjs. Run with node baseline.mjs.
import {nwMountainWorld,nwWorldPreset} from '../../../src/native/mountains.js';
import {NW_ARCHITECT_DEFAULTS} from '../../../src/native/architecture-rules.js';
import {nwCreateEditorHost} from '../../../src/native/engine/preview-host.js';
import {createHash} from 'node:crypto';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';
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
const cases=[[0,0],[4,1],[3,0],[5,0],[2,0]].map(([g,i])=>request(g,i));
const rows=[];
for(const recipe of cases){
 const samples=[];
 for(let run=0;run<3;run++){
  const start=performance.now(),city=nwMountainWorld(nwWorldPreset(structuredClone(recipe)));
  const ms=performance.now()-start;
  const {project,canvas,palette,scatter}=JSON.parse(new TextDecoder().decode(city.bytes));
  const host=nwCreateEditorHost();
  host.open(city.bytes);
  const counts={};
  for(const e of project.world.entities)counts[e.kind]=(counts[e.kind]??0)+1;
  const cores=city.summary.towns.cores;
  const result={sha256:hash(JSON.stringify([project,canvas,palette,scatter]).replace(/[0-9a-f]{32}/g,"namespace")),counts,relations:project.world.relations.length,
   requested:cores.reduce((n,c)=>n+c.requested,0),target:cores.reduce((n,c)=>n+c.target,0),bytes:city.bytes.length};
  if(run===0)rows.push({recipe,result,samples});
  else assert.deepEqual(result,rows.at(-1).result);
  samples.push(+ms.toFixed(2));
  console.error(recipe.name,run,ms.toFixed(1),counts.building,counts.terrainBand,counts.waterBody);
 }
}
console.log(JSON.stringify({node:process.version,cpu:cpus()[0].model,peakRSSKiB:process.resourceUsage().maxRSS,rows},null,2));
