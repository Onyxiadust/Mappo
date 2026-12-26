// Validate the completed edit, after any automatic splits, welds and landings.
// Opening an existing map or changing a label does not rebuild its network.
import {
 nwGeoFail, nwGeoPolyBox, nwGeometryPointLocation, nwGeometrySegmentsNear,
 nwGeometryWorldPolygons, nwRoadCentreline,
} from "mappo:native";

export function nwCheckJunctionSites(before,after,effects,m){
 const touched=new Set();
 for(const e of effects){
  m.spend();
  if(e.action!=='retire'&&['junction','road','building'].includes(e.kind))touched.add(e.id);
 }
 if(!touched.size)return;
 const old=new Map();
 for(const e of before.entities){m.spend();if(touched.has(e.id))old.set(e.id,e);}
 const points=[],moved=[],nodes=new Map(),roads=[],houses=[];
 let reshaped=false;
 for(const e of after.entities){
  m.spend();
  const prior=old.get(e.id);
  if(e.kind==='junction'){
   points.push(e);nodes.set(e.id,e);
   const p=e.geometry.position,q=prior?.geometry.position;
   if(touched.has(e.id)&&(p.x!==q?.x||p.y!==q?.y))moved.push(e);
  }else if(e.kind==='road'||e.kind==='building'){
   if(touched.has(e.id)){
    if(prior?.geometry===e.geometry&&(e.kind==='building'||
       prior.payload.startId===e.payload.startId&&prior.payload.endId===e.payload.endId))touched.delete(e.id);
    else reshaped=true;
   }
   (e.kind==='road'?roads:houses).push(e);
  }
 }
 if(!points.length||!reshaped&&!moved.length)return;
 // Sort once, then visit only junctions within each final segment or
 // footprint's bounding box. Exact tests below decide boundary contact.
 function index(rows){
  rows.sort((a,b)=>{m.spend();return a.geometry.position.x-b.geometry.position.x;});
  return (x0,y0,x1,y1,visit)=>{
   let lo=0,hi=rows.length;
   while(lo<hi){
    m.spend();const k=(lo+hi)>>>1;
    if(rows[k].geometry.position.x<x0)lo=k+1;else hi=k;
   }
   for(let k=lo;k<rows.length;k++){
    m.spend();const j=rows[k],p=j.geometry.position;
    if(p.x>x1)break;
    if(p.y>=y0&&p.y<=y1)visit(j,p);
   }
  };
 }
 const all=index(points),changed=moved.length?index(moved):null;
 for(const j of moved){
  const {x,y}=j.geometry.position;
  all(x,y,x,y,other=>{
   if(other!==j)nwGeoFail('Junction already occupies this point. Weld the junctions to connect them.',
    'GEOMETRIC_CONFLICT',{affectedRecordIds:[j.id,other.id]});
  });
 }
 for(const road of roads){
  m.spend();
  const {startId,endId}=road.payload;
  const visit=touched.has(road.id)||touched.has(startId)||touched.has(endId)?all:changed;
  if(!visit)continue;
  const pts=nwRoadCentreline(road,nodes);
  for(let i=1;i<pts.length;i++){
   m.spend();const a=pts[i-1],b=pts[i];
   visit(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y),(j,p)=>{
    if(j.id!==startId&&j.id!==endId&&nwGeometrySegmentsNear(p,p,a,b,0,m))
     nwGeoFail('Split the road to connect a junction at this point.',
      'RELATIONSHIP_CONFLICT',{affectedRecordIds:[j.id,road.id]});
   });
  }
 }
 for(const e of houses){
  m.spend();
  const visit=touched.has(e.id)?all:changed;
  if(!visit)continue;
  const polygons=nwGeometryWorldPolygons(e,m),b=nwGeoPolyBox(polygons,m);
  visit(b.minX,b.minY,b.maxX,b.maxY,(j,p)=>{
   if(nwGeometryPointLocation(p,polygons,m)!=='outside')
    nwGeoFail('A building footprint cannot cover a junction.',
     'GEOMETRIC_CONFLICT',{affectedRecordIds:[j.id,e.id]});
  });
 }
}
