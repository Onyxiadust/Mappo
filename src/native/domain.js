import {nwArchitectRecipe} from './architecture-rules.js';
import {nwArchitectCanvas} from './grand-architects.js';
import {nwPlotRecipe} from './surveyors.js';
import {nwGrowthRecipe} from './living-kingdom.js';
import {nwRoadCharter} from './kings-roads.js';
import {nwKingdomRecipe} from './kingdom.js';
import {nwStartGeneration} from './generation-foundation.js';
import {nwPlanningBlocks,nwReserveProperties} from './planning-ground.js';
// RT-09. The input is a native editor view. All construction, including
// district replacement, is confined to a detached document until import.
import {nwSurveyTerrain} from './topography.js';
import {NW_SITING} from './high-ground.js';
import {nwTerraceRecipe} from './terraces.js';
import {nwHillRecipe} from './hill-lords.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
import {nwClassifyOccupiedArea,nwGeometryPointLocation,nwGeometryWorldPolygons,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwGeometrySegmentsNear,nwRoadCentreline,nwValidateGeometry} from './engine/world-geometry.js';
import {nwAppearanceDocumentCapabilities,nwSecureNamespace} from './engine/preview-host.js';

export const NW_DOMAIN_DEFAULTS=Object.freeze({siting:'distributed',target:100,seed:42,homes:12,lots:'compact',estates:0,estate:'auto'});
const nwDomainAreas=new Set(['building','parcel','waterBody']);
function nwDomainIndex(world){return new Map(world.entities.map(e=>[e.id,e]));}
function nwDomainStop(reason){throw Error(reason);}
function nwDomainIsPoint(p){return p&&[p.x,p.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=NW_LIMITS.coordinate-210);}
export function nwDomainBox(a,b){
 if(!nwDomainIsPoint(a)||!nwDomainIsPoint(b)||Math.abs(a.x-b.x)<1||Math.abs(a.y-b.y)<1)nwDomainStop('Draw a reserve at least one metre wide and deep.');
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),r=Math.max(a.x,b.x),t=Math.max(a.y,b.y);
 return {outer:[{x,y},{x:r,y},{x:r,y:t},{x,y:t}],holes:[]};
}

// Remove only complete generated holdings directly owned by the chosen
// region. A shared dependency, custom record or policy veto cancels the plan.
function nwDomainRebuild(world,region,blocked,protectedLand,m){
 if(!region||region.origin!=='generated')nwDomainStop('Choose a generated district to replan.');
 const es=nwDomainIndex(world),remove=new Set(),links=new Set();
 const fail=()=>nwDomainStop('This district contains protected, edited or shared records. Keep it and build elsewhere.');
 for(const r of world.relations)if(r.kind==='admin-owner'&&r.targetId===region.id){
  const e=es.get(r.sourceId);
  if(!['building','parcel'].includes(e.kind)||e.origin!=='generated'||e.payload.label||e.payload.imagery||e.payload.imageResourceId||e.payload.assetDefinitionId)fail();
  const area=nwGeometryWorldPolygons(e,m);
  if(nwClassifyOccupiedArea(area,region.geometry.polygons,m)!=='contained'||protectedLand.some(ps=>nwGeometryPolygonsContact(area,ps,m)))fail();
  remove.add(e.id);
 }
 for(const r of world.relations)if(r.kind==='access-binding'&&remove.has(r.sourceId)){
  const e=es.get(r.targetId);
  if(e.kind!=='accessPath'||e.origin!=='generated'||protectedLand.some(ps=>nwGeometryPathHitsPolygons(e.geometry.points,e.payload.width/2,ps,m)))fail();
  remove.add(e.id);
 }
 for(const r of world.relations)if(remove.has(r.sourceId)||remove.has(r.targetId)){
  const valid=remove.has(r.sourceId)&&(r.kind==='admin-owner'&&r.targetId===region.id||
   r.kind==='access-binding'&&remove.has(r.targetId)||r.kind==='connection'&&es.get(r.sourceId).kind==='accessPath'&&es.get(r.targetId).kind==='road'&&!blocked.has(r.targetId));
  if(!valid)fail();
  links.add(r.id);
 }
 if(!remove.size)nwDomainStop('This district is empty. Choose Add to place properties.');
 for(const id of [...remove,...links])if(blocked.has(id)||world.policies.rules.some(r=>r.targetId===id))fail();
 const removed=world.entities.filter(e=>remove.has(e.id));
 world.entities=world.entities.filter(e=>!remove.has(e.id));
 world.relations=world.relations.filter(r=>!links.has(r.id));
 return removed;
}

function nwDomainAdd(world,kind,geometry,payload,origin='generated'){
 const a=world.allocation.namespaces[0],id='e:'+a.namespace+':'+(++a.highWater);
 world.entities.push({id,kind,origin,geometry,payload});return id;
}
function nwDomainStreet(project,points,protectedLand,m){
 if(!Array.isArray(points)||points.length!==2||!points.every(nwDomainIsPoint)||Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y)<24)
  nwDomainStop('Draw a street at least 24 m long inside the map limits.');
 const world=project.world,es=nwDomainIndex(world),[a,b]=points;
 const fail=()=>nwDomainStop('Move the street clear of protected land, parcels, paths, roads, rims and water.');
 for(const ps of protectedLand)if(nwGeometryPathHitsPolygons(points,1.8,ps,m))fail();
 for(const e of world.entities){
  if(nwDomainAreas.has(e.kind)&&nwGeometryPathHitsPolygons(points,1.8,nwGeometryWorldPolygons(e,m),m))fail();
  if(e.kind==='accessPath'||e.kind==='road'){
   const line=e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;
   for(let i=1;i<line.length;i++)if(nwGeometrySegmentsNear(a,b,line[i-1],line[i],1.8+e.payload.width/2,m))fail();
  }
 }
 const [startId,endId]=points.map(({x,y})=>nwDomainAdd(world,'junction',{kind:'point',position:{x:x||0,y:y||0,z:0}},{}));
 const id=nwDomainAdd(world,'road',{kind:'path',interior:[]},{class:'ordinary',rights:'public',width:3.6,startId,endId});
 nwValidateGeometry(project,m);
 return id;
}

function nwDomainMasked(project,polygons){
 const extra=polygons.map((ps,i)=>({kind:'parcel',id:'mask-'+i,geometry:{kind:'area',polygons:ps}}));
 return {...project,world:{...project.world,entities:project.world.entities.concat(extra)}};
}

// Look for a level run with clear land beside it. A suggested centerline
// still has to pass the same physical checks as a user-drawn street.
export function nwSuggestStreet(view,anchor=null,reserves=[],regionId=null){
 const {project}=view.document,world=project.world,blocked=nwPlanningBlocks(world),b=view.plan.bounds;
 const masks=world.entities.filter(e=>e.kind==='region'&&e.id!==regionId||
  blocked.has(e.id)&&['terrainBand','region','settlement'].includes(e.kind)).map(e=>e.geometry.polygons);
 for(const [a,b] of reserves)masks.push([nwDomainBox(a,b)]);
 const model=nwDomainMasked(project,masks),point=anchor??{x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2};
 if(!nwDomainIsPoint(point))nwDomainStop('Choose a central site inside the map limits.');
 const {cells}=nwSurveyTerrain(model,{x:Math.round(point.x)-120,y:Math.round(point.y)-120,size:10,cols:24,rows:24});
 let best=null,score=-Infinity;
 const center=c=>({x:c.x+5,y:c.y+5});
 for(const [i,c] of cells.entries()){
  if(c.kind!=='clear')continue;
  for(const stride of [1,24]){
   let room=0;
   for(let n=0;n<16;n++){
    const j=i+n*stride,t=cells[j];
    if(!t||stride===1&&j%24<i%24||t.kind!=='clear'||t.bandId!==c.bandId)break;
    for(const k of [-1,1]){
     const u=cells[j+k*(stride===1?24:1)];
     if(u?.kind==='clear'&&u.bandId===c.bandId)room++;
    }
    if(n<4||room<6)continue;
    const a=center(c),b=center(t),distance=Math.hypot((a.x+b.x)/2-point.x,(a.y+b.y)/2-point.y);
    const value=2*n+room-distance*.45;
    if(value>score){best=[a,b];score=value;}
   }
  }
 }
 if(!best)nwDomainStop('No clear street near that site. Choose another point on dry ground.');
 return best;
}

export function nwDomainPlan(view,settings={}){
 const p={...NW_DOMAIN_DEFAULTS,...settings},m=nwCreateStructureMeter();
 nwTerraceRecipe(p);
 if(Object.hasOwn(p,'architecture'))p.architecture=nwArchitectRecipe(p.architecture,p);
 if(Object.hasOwn(p,'plots'))p.plots=nwPlotRecipe(p.plots,p);
 if(Object.hasOwn(p,'growth'))p.growth=nwGrowthRecipe(p.growth,p);
 if(Object.hasOwn(p,'hearts'))p.hearts=nwKingdomRecipe(p.hearts,p);
 if(Object.hasOwn(p,'arteries'))p.arteries=nwRoadCharter(p.arteries,p);
 if(p.rebuild!==undefined&&typeof p.rebuild!=='boolean')nwDomainStop('Choose Add or Replan.');
 if(p.estates!==0)nwHillRecipe(p);
 if(p.grounds!==undefined&&(typeof p.grounds!=='boolean'||p.grounds&&!p.estates))nwDomainStop('Select at least one estate for specialized grounds.');
 if(!NW_SITING.includes(p.siting)||!Number.isSafeInteger(p.seed)||p.seed<0||p.seed>4294967295||
   !Number.isInteger(p.target)||p.target<1||p.target>200||p.anchor&&!nwDomainIsPoint(p.anchor))nwDomainStop('Check the location, seed and planning area.');
 if(p.reserves&&(!Array.isArray(p.reserves)||p.reserves.length>12))nwDomainStop('Use up to twelve reserves per plan.');
 const pipeline=nwStartGeneration('existing',p,view);
 const source=view.document,project=structuredClone(source.project),world=project.world;
 const existing=nwDomainIndex(world),region=p.regionId?existing.get(p.regionId):null,blocked=new Set(pipeline.intent.protectedIds);
 if(p.regionId&&region?.kind!=='region')nwDomainStop('Select a region on the current map.');
 const owner=world.relations.find(r=>r.kind==='admin-owner'&&r.sourceId===region?.id);
 if(region&&(blocked.has(region.id)||owner&&(blocked.has(owner.id)||blocked.has(owner.targetId))))nwDomainStop('This region or its settlement is locked or prohibited.');
 for(const [a,b] of p.reserves??[])nwDomainAdd(world,'region',{kind:'area',z:0,polygons:[nwDomainBox(a,b)]},{role:'conceptual'},'authored');
 const protectedLand=world.entities.filter(e=>e.kind==='region'&&e!==region||
  blocked.has(e.id)&&['terrainBand','settlement'].includes(e.kind)).map(e=>e.geometry.polygons);
 const removed=p.rebuild?nwDomainRebuild(world,region,blocked,protectedLand,m):[];
 // Rebuild credits only records actually removed from the detached copy.
 nwReserveProperties(world,p.homes,(p.street?3:0)+(region?0:2),region?0:1);
 const newRoad=p.street?nwDomainStreet(project,p.street,protectedLand,m):null;
 const es=nwDomainIndex(world),paths=[],obstacles=[...protectedLand],eligible=[];
 let rise=1;
 for(const e of world.entities){
  m.spend();
  if(e.kind==='terrainBand')rise=Math.max(rise,Math.abs(e.payload.deltaMm)/1000);
  if(e.kind==='building'||e.kind==='parcel')obstacles.push(nwGeometryWorldPolygons(e,m));
  if(e.kind==='accessPath')paths.push(e);
  if(e.kind!=='road'||e.payload.class!=='ordinary'||e.payload.rights!=='public'||blocked.has(e.id)||newRoad&&e.id!==newRoad)continue;
  const line=nwRoadCentreline(e,es);
  let distance=Infinity;
  if(p.anchor)for(let j=1;j<line.length;j++){
   const a=line[j-1],dx=line[j].x-a.x,dy=line[j].y-a.y;
   const k=Math.max(0,Math.min(1,((p.anchor.x-a.x)*dx+(p.anchor.y-a.y)*dy)/(dx*dx+dy*dy)));
   distance=Math.min(distance,Math.hypot(p.anchor.x-a.x-k*dx,p.anchor.y-a.y-k*dy));
  }
  if(!p.anchor||distance<90)eligible.push({id:e.id,distance});
 }
 if(!eligible.length)nwDomainStop('Choose a site near a public level road, or draw a starter street on dry ground.');
 // Treat excluded land as occupied for the survey without changing its
 // actual administrative meaning. Keep every existing road as an obstacle.
 const survey=nwDomainMasked(project,protectedLand);
 const scope={region,survey,blocked,
  clearRoad(ps,r,m){
   for(const area of obstacles)if(nwGeometryPathHitsPolygons(ps,r,area,m))return false;
   if(region&&nwGeometryPointLocation(ps[0],region.geometry.polygons,m)!=='inside')return false;
   for(let i=1;i<ps.length;i++){
    const touches=(a,b,d)=>nwGeometrySegmentsNear(ps[i-1],ps[i],a,b,d,m);
    if(region)for(const poly of region.geometry.polygons)for(const ring of [poly.outer,...poly.holes])
     if(ring.some((a,k)=>touches(a,ring[(k+1)%ring.length],r)))return false;
    for(const e of paths)for(let j=1;j<e.geometry.points.length;j++)
     if(touches(e.geometry.points[j-1],e.geometry.points[j],r+e.payload.width/2))return false;
   }
   return true;
  },
  anchor:p.anchor,roads:new Set(eligible.sort((a,b)=>a.distance-b.distance).slice(0,16).map(e=>e.id)),
  inside:region?(ps,m)=>nwClassifyOccupiedArea(ps,region.geometry.polygons,m)==='contained':null,
  clear(c,m){
   if(c.survey||c.site)for(const e of paths)if(nwGeometryPathHitsPolygons(e.geometry.points,e.payload.width/2,c.parcel,m))return false;
   for(const ps of obstacles)if(nwGeometryPolygonsContact(c.parcel,ps,m)||nwGeometryPathHitsPolygons(c.path,.5,ps,m))return false;
   for(const e of paths)for(let j=1;j<e.geometry.points.length;j++)
    for(let k=1;k<c.path.length;k++)if(nwGeometrySegmentsNear(c.path[k-1],c.path[k],e.geometry.points[j-1],e.geometry.points[j],.5+e.payload.width/2,m))return false;
   return true;
  }};
 const recipe={...p,travel:'road',rise,levels:Math.max(1,world.entities.filter(e=>e.kind==='terrainBand').length)};
 const {settlement,terraces,roads}=pipeline.settle(project,recipe,pipeline.ground(project),scope);
 let doc={...source,project,documentId:'d:'+nwSecureNamespace(),savedAt:new Date().toISOString()};
 if(p.architecture||p.grounds&&terraces.estates.length||removed.length&&source.canvas){
  doc=nwAppearanceDocumentCapabilities({...doc,canvas:nwArchitectCanvas(project,terraces.architecture,source.canvas,terraces.estates)},m);
 }
 const {bytes,planning,view:next}=pipeline.admit(doc);
 return {bytes,planning,plan:next.plan,document:next.document,settlement,terraces,newRoad,...(roads?{branches:roads.branches}:{}),
  removed:removed.map(e=>e.id),added:world.entities.filter(e=>!existing.has(e.id)).map(e=>e.id)};
}
