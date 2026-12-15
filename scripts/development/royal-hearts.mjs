// Detached Batch II qualification. Run directly and with native-current-tests.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nwStudioTown,nwStudioDefaults,nwGuildStudio} from '../../src/native/preview-generation.js';
import {NW_ROAD_PATTERNS} from '../../src/native/engine/town-generator.js';
import {summarize,collect} from './royal-realism.mjs';

const types=['market','crossroads','green','temple','hall','castle'];
const make=(n,pattern,hearts,p=nwStudioDefaults())=>{
 p.generator=3;p.formatVersion=4;p.hearts=hearts;
 Object.assign(p.settings,{target:n,centers:hearts.length,pattern});
 p.advanced={shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null};
 return p;
};
const heart=(kind,position=null,strength=100)=>({kind,position,strength});
function prove(p){
 const town=nwStudioTown(p),{centers,sites}=town.settlement;
 const world=JSON.parse(new TextDecoder().decode(town.bytes)).project.world;
 assert.equal(centers.length,p.hearts.length);
 assert.equal(sites.length,p.settings.target);
 assert.equal(town.settlement.open.length,Math.ceil(sites.length*p.settings.openPercent/(100-p.settings.openPercent)));
 if(p.settings.target===2048)assert(centers.every(c=>c.population>1),'Vacancies emptied a test center');
 for(const [i,c] of centers.entries()){
  assert.equal(c.kind,p.hearts[i].kind);assert.equal(c.center,i);
  assert(sites.some(s=>s.key===c.key));assert.equal(c.population,sites.filter(s=>s.center===i).length);
 }
 const of=k=>world.entities.filter(e=>e.kind===k);
 const graph=new Map(of('junction').map(v=>[v.id,[]])),roads=new Set();
 for(const e of of('road')){
  const {startId:a,endId:b}=e.payload;
  graph.get(a).push(b);graph.get(b).push(a);roads.add(e.id);
 }
 const seen=new Set([graph.keys().next().value]);
 for(const id of seen)for(const next of graph.get(id))seen.add(next);
 assert.equal(seen.size,graph.size);
 const link=k=>new Map(world.relations.filter(r=>r.kind===k).map(r=>[r.sourceId,r.targetId]));
 const paths=link('access-binding'),joins=link('connection');
 assert.equal(of('building').length,p.settings.target);
 for(const h of of('building'))assert(roads.has(joins.get(paths.get(h.id))));
 const digest=createHash('sha256').update(JSON.stringify(world).replace(/[a-f0-9]{32}/g,'NS')).digest('hex');
 console.log(JSON.stringify({pattern:p.settings.pattern,n:sites.length,seed:p.seed,hearts:p.hearts,counts:centers.map(c=>c.population),digest}));
 return digest;
}
const mode=process.argv[2];
if(mode==='legacy'){
 const rows=[];
 for(const pattern of NW_ROAD_PATTERNS)for(const n of pattern==='organic'?[72,18,160]:[72])
  for(let i=0;i<32;i++)rows.push(collect(pattern,n,i));
 assert.deepEqual(summarize(rows),JSON.parse(readFileSync(new URL('../../docs/development/metrics/royal-realism.json',import.meta.url))));
 console.log('288 Diversity matches');
}else if(mode==='large'){
 for(const pattern of NW_ROAD_PATTERNS)prove(make(2048,pattern,[heart('market',[20,25]),heart('temple',[50,60]),heart('castle',[80,75])]));
}else{
 assert(!mode);
 for(const pattern of NW_ROAD_PATTERNS){
  const variants=types.map(k=>prove(make(72,pattern,[heart(k)])));
  assert(new Set(variants).size>=4);
  for(const n of [1,2,18,192,193]){
   const p=make(n,pattern,types.slice(0,Math.min(n,3)).map(k=>heart(k,[50,50])));
   p.seed=4294967295;p.places=[];prove(p);
  }
 }
 for(const shape of ['drawn','clusters','crescent']){
  const p=make(100,'organic',[heart('green',[0,100],25),heart('hall',[100,0],200)]);
  Object.assign(p.advanced,{shape,districts:{merchant:1,residential:3},forms:{T:1,L:1}});
  if(shape==='drawn')p.advanced.outline=[[5,5],[95,5],[95,50],[65,50],[65,95],[5,95]];
  p.places=['hall','green'];prove(p);
 }
 const pack=JSON.parse(readFileSync(new URL('../../docs/plans/0.4x/Weavers.generation-pack.json',import.meta.url)));
 const p=nwGuildStudio(pack).defaults();
 prove(make(72,p.settings.pattern,[heart('crossroads')],p));
}
