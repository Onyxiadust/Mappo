// RGEO-13 operates on a detached regional draft. Never infer permission
// from a terrain seed or reconstruct a user's open map from a recipe.
import {nwGeometryPointLocation,nwGeometryPolygonsContact} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwEvaluateScatter,NW_SCATTER_LIMITS} from './engine/world-scatter.js';
import {nwStartGeneration} from './generation-foundation.js';
import {nwPlanningBlocks} from './planning-ground.js';

export function nwSculptSettings(s,version){
 const uint=(n,max)=>Number.isSafeInteger(n)&&!Object.is(n,-0)&&n>=0&&n<=max;
 const record=o=>o&&Object.getPrototypeOf(o)===Object.prototype;
 if(!record(s)||Object.keys(s).sort().join()!=='area,grade,groves,height,protect,water'||typeof s.water!=='boolean'||
  !uint(s.area,Number.MAX_SAFE_INTEGER)||!uint(s.height,100000)||!uint(s.grade,100)||!s.grade||
  !Array.isArray(s.protect)||s.protect.some(k=>typeof k!=='string'||!k||k.length>256)||
  new Set(s.protect).size!==s.protect.length||!record(s.groves)||
  Object.keys(s.groves).length>(version===28?NW_SCATTER_LIMITS.sources:0)||
  Object.entries(s.groves).some(([k,v])=>!/^w[0-9a-z]+$/.test(k)||!uint(v,4294967295)))
  throw Error('Invalid sculpting settings.');
 return Object.freeze({...s,protect:Object.freeze([...s.protect]),groves:Object.freeze({...s.groves})});
}
function nwSculptArea(polygons){
 let total=0;
 for(const {outer} of polygons){
  let twice=0;
  for(let i=0;i<outer.length;i++){
   const a=outer[i],b=outer[(i+1)%outer.length];twice+=a.x*b.y-b.x*a.y;
  }
  total+=Math.abs(twice)/2;
 }
 return Math.ceil(total);
}

export function nwSculptDraft(city,p){
 const s=p.sculpt,doc=JSON.parse(new TextDecoder().decode(city.bytes)),{project}=doc;
 const {entities}=project.world,blocked=nwPlanningBlocks(project.world);
 if(entities.some(e=>e.origin!=='generated'))throw Error('Sculpting requires an unedited generated draft.');
 const bands=entities.filter(e=>e.kind==='terrainBand'),byId=new Map(bands.map(e=>[e.id,e]));
 const water=city.plan.areas.filter(a=>a.kind==='waterBody');
 const ramps=city.plan.roads.filter(r=>r.incline);
 const inside=(point,b)=>nwGeometryPointLocation(point,b.geometry.polygons,nwCreateStructureMeter())==='inside';
 const ancestors=b=>{
  const rows=[];for(let e=b;e;e=byId.get(e.payload.parentId))rows.push(e);
  return rows;
 };
 // Lowering a parent lowers every child. Protect the entire support
 // chain of a locked child and require separate permission for wet ground.
 for(const b of bands)if(b.origin!=='generated'||blocked.has(b.id)||s.protect.includes(b.payload.name))
  for(const e of ancestors(b))blocked.add(e.id);
 const changes=[],options=[],affected=new Set(),skipped={protected:0,water:0,area:0,nested:0};
 let area=0;
 if(s.area&&s.height){
  for(const b of bands){
   const roads=ramps.filter(r=>r.grade>s.grade&&inside(r.points[0],b)!==inside(r.points.at(-1),b));
   if(!roads.length)continue;
   const size=nwSculptArea(b.geometry.polygons);
   const steepest=Math.max(...roads.map(r=>r.grade));
   const wet=water.some(a=>nwGeometryPolygonsContact(a.polygons,b.geometry.polygons,nwCreateStructureMeter()));
   options.push({b,size,steepest,wet,roads});
  }
  options.sort((a,b)=>b.steepest-a.steepest||a.size-b.size);
  for(const {b,size,steepest,wet,roads} of options){
   if(blocked.has(b.id)){skipped.protected++;continue;}
   if(wet&&!s.water){skipped.water++;continue;}
   if(area+size>s.area){skipped.area++;continue;}
   if(affected.has(b.id)||ancestors(b).some(e=>changes.some(c=>c.id===e.id))){skipped.nested++;continue;}
   const old=b.payload.deltaMm,abs=Math.abs(old);
   const drop=Math.min(s.height*1000,abs-Math.max(1,Math.floor(abs*s.grade/steepest)));
   if(drop<=0)continue;
   b.payload.deltaMm=old-Math.sign(old)*drop;
   area+=size;
   for(const e of ancestors(b))affected.add(e.id);
   changes.push({wet,name:b.payload.name,id:b.id,area:size,from:old/1000,to:b.payload.deltaMm/1000,ramps:roads.length});
  }
 }
 let rerolled=0;
 for(const source of doc.scatter?.sources??[]){
  // A saved reroll can refer to a former member of a joined wood.
  // Prefer an explicit edit of the combined source when both exist.
  const key=Object.hasOwn(s.groves,source.key)?source.key:
   city.wilderness?.joined?.[source.key]?.find(k=>Object.hasOwn(s.groves,k));
  if(!key)continue;
  source.seed=s.groves[key];rerolled++;
 }
 const report={changes,skipped,area,rerolled,missing:Object.keys(s.groves).length-rerolled,
  before:Math.max(0,...ramps.map(r=>r.grade)),remaining:ramps.filter(r=>r.grade>s.grade).length};
 const summary={...city.summary,sculpt:report};
 if(!changes.length&&!rerolled)return {...city,summary,recipe:p};
 const {view,bytes,planning}=nwStartGeneration('landscape',p).admit(doc);
 const grades=new Map(view.plan.roads.filter(r=>r.incline).map(r=>[r.id,r.grade]));
 if(ramps.some(r=>!(grades.get(r.id)<=r.grade+1e-8)))throw Error('A climb became steeper. Reduce the adjustment.');
 report.remaining=[...grades.values()].filter(n=>n>s.grade+1e-8).length;
 if(summary.highways)summary.highways={...summary.highways,maxGrade:Math.max(0,...grades.values())};
 const adjusted=bands.filter(b=>changes.some(c=>c.id===b.id));
 summary.regionPlan={...summary.regionPlan,centers:summary.regionPlan.centers.map(c=>{
  const i=adjusted.findIndex(b=>inside(c,b));
  return i<0?c:{...c,height:c.height+changes[i].to-changes[i].from};
 })};
 const result={...city,summary,recipe:p,bytes,planning,plan:view.plan,
  bands:city.bands.map(b=>({...b,deltaMm:bands.find(e=>e.payload.name===b.name)?.payload.deltaMm??b.deltaMm}))};
 if(city.wilderness){
  const instances=doc.scatter?nwEvaluateScatter(doc.scatter,project,nwCreateStructureMeter(),doc.palette).instances:[];
  result.wilderness={...city.wilderness,project,instances,sources:doc.scatter?.sources??[]};
  summary.wild={...summary.wild,instances:instances.length};
 }
 return result;
}
