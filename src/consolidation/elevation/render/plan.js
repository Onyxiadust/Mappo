// plan · preview-renderer.js
import {
  continuousRoadBand, crossingLevels,
} from "../validation/terrain-occupancy.js";
import {
  nwBridgeDecks, nwBuildImageWarpMesh, nwCreateStructureMeter, nwGeometryPointLocation, nwGeometryWorldPolygons,
  nwImagePlacement, nwLedgerMeasure, nwResolveImagery, nwRiverLip, nwRoadCentreline,
} from "mappo:native";
import {
  worldShoulder,
} from "./shoulders.js";

export function planningRelief(bands){
 const profiles=[];
 for(const b of bands){
  if(!continuousRoadBand(b))continue;
  const {deltaMm,slopePercent}=b.payload;
  profiles.push(worldShoulder({id:b.id,polygons:b.geometry.polygons,riseMm:deltaMm,slopePercent}));
 }
 return !profiles.length?null:p=>{
  let z=0;
  for(const s of profiles){
   if(p.x<s.left||p.x>s.right||p.y<s.bottom||p.y>s.top)continue;
   z+=s.height(s.distance(p.x,p.y));
  }
  return z;
 };
}

export function nwRenderPlan(project,m=nwCreateStructureMeter()){
 return nwLedgerMeasure(m,'render-plan',()=>{
 const entities=new Map(),areas=[],roads=[],paths=[],junctions=[],images=[],bound=new Set();
 for(const r of project.world.relations){m.spend();if(r.kind==='access-binding')bound.add(r.sourceId);}
 for(const e of project.world.entities){m.spend();entities.set(e.id,e);if(e.payload.imagery)images.push(e.payload.imagery);}
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const add=p=>{m.spend();minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);};
 for(const e of entities.values()){
  m.spend();if(['assetDefinition','imageResource'].includes(e.kind))continue;const g=e.geometry;
  if(g.kind==='area'||g.kind==='localArea'){
   const polygons=nwGeometryWorldPolygons(e,m);
   for(const p of polygons){for(const v of p.outer)add(v);for(const h of p.holes)for(const v of h)add(v);}
   const image=nwResolveImagery(e,entities,m);
   let terrace=null;
   if(e.kind==='terrainBand'){
    let cursor=e,heightMm=0,depth=0;
    while(cursor){m.spend();heightMm+=cursor.payload.deltaMm;depth++;cursor=entities.get(cursor.payload.parentId);}
    terrace={heightMm,depth,riseMm:e.payload.deltaMm,slopePercent:e.payload.slopePercent??100,...(e.origin==='generated'?{generatedTerrain:true}:{})};
   }
   areas.push({id:e.id,kind:e.kind,polygons,...terrace,...(e.kind==='waterBody'?{waterKind:e.payload.waterKind}:{}),...(image?{imagery:image,imageAngle:e.geometry.transform.rotation,imagePose:e.geometry.transform,imagePlacement:nwImagePlacement(e,m,image),imageWarpMesh:e.payload.imagePlacement?.warp?nwBuildImageWarpMesh(e.payload.imagePlacement,e.geometry.polygons,m):null}:{}),...(e.kind==='building'&&e.payload.functionalClass==='access-required'&&!bound.has(e.id)?{disconnected:true}:{})});
  }else if(g.kind==='point'){add(g.position);junctions.push({id:e.id,position:g.position});}
  else if(e.kind==='bridgeSpan'){for(const deck of nwBridgeDecks(e,entities,m)){for(const p of deck.points){const r=deck.width/2;add({x:p.x-r,y:p.y-r});add({x:p.x+r,y:p.y+r});}paths.push({...deck,kind:'bridgeSpan'});}}
  else{
   const points=g.kind==='path'?nwRoadCentreline(e,entities):g.points;
   for(const p of points){const r=e.payload.width/2;add({x:p.x-r,y:p.y-r});add({x:p.x+r,y:p.y+r});}
   (e.kind==='road'?roads:paths).push({id:e.id,points,width:e.payload.width,...(['ramp','footRamp'].includes(e.payload.class)?{incline:e.payload.class}:{})});
  }
 }
 if(paths.some(p=>p.kind==='bridgeSpan')&&areas.some(a=>a.kind==='terrainBand')){
  const hillRows=areas.filter(a=>a.kind==='terrainBand').map(a=>entities.get(a.id));
  const sections=new Map();
  for(const deck of paths)if(deck.kind==='bridgeSpan'){
   const index=sections.get(deck.id)??0;sections.set(deck.id,index+1);
   const span=entities.get(deck.id).geometry.intervals[index],carrier=entities.get(span.carrierId);
   if(carrier?.kind==='road'){
    const levels=crossingLevels(carrier,span,deck,entities,hillRows,m);
    if(levels)deck.levels=levels;
   }
  }
 }
 const shoulders=roads.some(r=>r.incline)?areas.filter(a=>a.kind==='terrainBand'&&a.slopePercent<=70).map(worldShoulder):[];
 function elevation(point){
  let level=0,height=0;
  for(const a of areas){
   m.spend();
   if(a.depth>level&&nwGeometryPointLocation(point,a.polygons,m)==='inside'){level=a.depth;height=a.heightMm;}
  }
  for(const s of shoulders)height+=1000*s.at(point.x,point.y);
  return Math.round(height);
 }
 for(const r of roads)if(r.incline){
  r.riseMm=elevation(r.points.at(-1))-elevation(r.points[0]);
  let run=0;
  for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];run+=Math.hypot(b.x-a.x,b.y-a.y);}
  r.grade=Math.abs(r.riseMm)/(10*run);
 }
 const bands=areas.filter(a=>a.kind==='terrainBand');
 if(bands.length)for(const body of areas){
  m.spend();if(body.waterKind!=='river')continue;
  const falls=[];
  for(const band of bands){
   m.spend();const crest=nwRiverLip(body.polygons,band.polygons[0].outer,m);
   if(crest)falls.push({bandId:band.id,...crest,riseMm:band.riseMm,heightMm:band.heightMm});
  }
  if(falls.length)body.falls=falls.sort((a,b)=>b.heightMm-a.heightMm);
 }
 const bounds=Number.isFinite(minX)?{minX,minY,maxX,maxY}:{minX:-10,minY:-10,maxX:10,maxY:10};
 return {areas,roads,paths,junctions,bounds,images};
 });
}
