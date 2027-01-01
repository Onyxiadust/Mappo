// IX-A. Derive property membership from accepted world geometry only.
// The parcel ID survives archive round trips. Never infer ownership by ID order.
import {nwClassifyOccupiedArea,nwGeometryWorldPolygons,nwGeometryPointLocation,nwRoadCentreline} from './world-geometry.js';
import {nwBridgeDecks} from './world-water.js';
import {nwCreateStructureMeter} from './world-structure.js';
import {NwDiagnosticError} from './world-diagnostic.js';

function nwEstateBounds(points,m){
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(const {x,y} of points){
  m.spend();left=Math.min(left,x);right=Math.max(right,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
 }
 return {left,right,bottom,top};
}
function nwEstateNear(a,b,r=0){
 return a.left<=b.right+r&&b.left<=a.right+r&&a.bottom<=b.top+r&&b.bottom<=a.top+r;
}
function nwEstateRingArea(ring){
 const o=ring[0];let sum=0;
 for(let i=1;i<ring.length-1;i++){
  const a=ring[i],b=ring[i+1];
  sum+=(a.x-o.x)*(b.y-o.y)-(b.x-o.x)*(a.y-o.y);
 }
 return Math.abs(sum)/2;
}
function nwEstateArea(polys){
 return polys.reduce((v,p)=>v+nwEstateRingArea(p.outer)-p.holes.reduce((s,h)=>s+nwEstateRingArea(h),0),0);
}
function nwEstateDistance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y;
 const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
 return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
function nwEstateClear(p,points,r,closed,m){
 for(let i=closed?0:1;i<points.length;i++){
  m.spend();if(nwEstateDistance(p,points[i?i-1:points.length-1],points[i])<=r)return false;
 }
 return true;
}
function nwEstateMargin(p,polys,r,m){
 return polys.every(poly=>[poly.outer,...poly.holes].every(ring=>nwEstateClear(p,ring,r,true,m)));
}

// On-demand index. Only parcels intersecting a footprint's box reach the
// exact occupied-area classifier, including holes and disconnected parts.
export function nwEstateIndex(project,m=nwCreateStructureMeter(6000000)){
 const byId=new Map(),lots=[],houses=[],bindings=new Map(),connections=new Map();
 for(const e of project.world.entities){
  m.spend();byId.set(e.id,e);
  if(e.kind!=='parcel'&&e.kind!=='building')continue;
  const polys=nwGeometryWorldPolygons(e,m),box=nwEstateBounds(polys.flatMap(p=>p.outer),m);
  const row={id:e.id,polys,box,area:nwEstateArea(polys)};
  if(e.kind==='parcel')lots.push(row);else houses.push(row);
 }
 for(const r of project.world.relations){
  m.spend();
  if(r.kind==='access-binding')bindings.set(r.sourceId,r.targetId);
  if(r.kind==='connection')connections.set(r.sourceId,r.targetId);
 }
 lots.sort((a,b)=>a.box.left-b.box.left);
 const owners=new Map();
 function locate(h){
  if(owners.has(h.id))return owners.get(h.id);
  const hits=[];
  for(const lot of lots){
   m.spend();if(lot.box.left>h.box.left)break;
   if(lot.box.right<h.box.right||lot.box.top<h.box.top||lot.box.bottom>h.box.bottom)continue;
   if(nwClassifyOccupiedArea(h.polys,lot.polys,m)==='contained')hits.push(lot.id);
  }
  owners.set(h.id,hits);return hits;
 }
 return {lots,houses,byId,bindings,connections,locate};
}

export function nwPropertySurvey(project,id,revision){
 const m=nwCreateStructureMeter(6000000);
 const {lots,houses,byId,bindings,connections,locate}=nwEstateIndex(project,m);
 const house=houses.find(h=>h.id===id);
 if(house){
  const ids=locate(house);
  if(ids.length!==1)return {revision,status:ids.length?'ambiguous':'unassigned',buildingId:id,candidates:ids};
  id=ids[0];
 }
 const lot=lots.find(l=>l.id===id);
 if(!lot)throw new NwDiagnosticError('INVALID_INPUT','Choose a parcel or building.');
 const buildings=[],excluded=[],obstacles=[],corridors=[];
 const round=n=>Math.round(n*100)/100;
 const {left,right,bottom,top}=lot.box;
 const step=Math.max(.5,(right-left)/64,(top-bottom)/64),r=step*Math.SQRT1_2;
 for(const h of houses){
  m.spend();if(!nwEstateNear(h.box,lot.box,r+.5))continue;
  obstacles.push(h.polys);
  const candidates=locate(h);
  if(candidates.length===1&&candidates[0]===id){
   const pathId=bindings.get(h.id)??null;
   buildings.push({id:h.id,area:round(h.area),pathId,roadId:connections.get(pathId)??null});
  }else if(candidates.includes(id))excluded.push({id:h.id,reason:'ambiguous'});
  else if(nwClassifyOccupiedArea(h.polys,lot.polys,m)==='partial-overlap')excluded.push({id:h.id,reason:'crosses boundary'});
 }
 // Largest served footprint wins, then size and stable entity identity.
 buildings.sort((a,b)=>Number(!!b.pathId)-Number(!!a.pathId)||b.area-a.area||(a.id<b.id?-1:1));
 const main=buildings[0];
 for(const b of buildings)b.role=b===main?'principal':b.area<main.area*.3?'auxiliary':'secondary';
 for(const e of byId.values()){
  m.spend();
  if(e.kind==='waterBody'&&e.geometry.polygons){
   const polys=e.geometry.polygons;
   if(nwEstateNear(nwEstateBounds(polys.flatMap(p=>p.outer),m),lot.box,r+.5))obstacles.push(polys);
  }
  // Use the same sliced, full-width intervals as physical placement.
  // Cell exclusion below tests the union, including shared carrier space.
  if(e.kind==='bridgeSpan'){
   for(const {points,width} of nwBridgeDecks(e,byId,m)){
    const radius=width/2;
    if(nwEstateNear(nwEstateBounds(points,m),lot.box,radius+r))corridors.push({id:e.id,points,radius});
   }
   continue;
  }
  const points=e.kind==='road'?nwRoadCentreline(e,byId):e.kind==='accessPath'?e.geometry.points:null;
  if(!points)continue;
  const radius=e.payload.width/2;
  if(nwEstateNear(nwEstateBounds(points,m),lot.box,radius+r))corridors.push({id:e.id,points,radius});
 }
 // Follow the final leg toward the road, regardless of array order.
 // A bound drive without a road still points away from its entrance.
 const path=corridors.find(c=>c.id===main?.pathId)?.points;
 let doorEnd,roadEnd;
 if(path)for(const link of project.world.relations){
  m.spend();
  if(link.kind==='access-binding'&&link.sourceId===main.id&&link.targetId===main.pathId)doorEnd=link.payload.providerPort.end;
  if(link.kind==='connection'&&link.sourceId===main.pathId&&link.targetId===main.roadId)roadEnd=link.payload.sourcePort.end;
 }
 const reversed=roadEnd?roadEnd==='start':doorEnd==='end';
 const a=path?.at(reversed?1:-2),b=path?.at(reversed?0:-1),len=a&&b?Math.hypot(b.x-a.x,b.y-a.y):0;
 const front=len?{x:(b.x-a.x)/len,y:(b.y-a.y)/len}:null;
 const projectOn=p=>p.x*front.x+p.y*front.y;
 let lo=Infinity,hi=-Infinity;
 if(front)for(const poly of lot.polys)for(const p of poly.outer){
  const d=projectOn(p);lo=Math.min(lo,d);hi=Math.max(hi,d);
 }
 // A cell counts only if its entire circumscribed disk clears boundaries,
 // existing structures and corridors. This is a lower bound, never a permit.
 const squares=new Uint8Array(65*65);
 let largest=0;
 const cells=[],zones={front:0,side:0,rear:0,unoriented:0};
 for(let i=0;i<64&&(i+1)*step<=right-left;i++)for(let j=0;j<64&&(j+1)*step<=top-bottom;j++){
  m.spend();const p={x:left+(i+.5)*step,y:bottom+(j+.5)*step};
  if(nwGeometryPointLocation(p,lot.polys,m)!=='inside'||!nwEstateMargin(p,lot.polys,r,m))continue;
  if(obstacles.some(polys=>nwGeometryPointLocation(p,polys,m)!=='outside'||!nwEstateMargin(p,polys,r+.5,m)))continue;
  if(corridors.some(c=>!nwEstateClear(p,c.points,r+c.radius,false,m)))continue;
  const depth=front?(hi-projectOn(p))/(hi-lo):null;
  const zone=!front?'unoriented':depth<.25?'front':depth>.65?'rear':'side';
  // Largest contiguous axis-aligned clear square, in cells.
  const k=(i+1)*65+j+1;
  squares[k]=1+Math.min(squares[k-1],squares[k-65],squares[k-66]);
  largest=Math.max(largest,squares[k]);
  zones[zone]+=step*step;cells.push({...p,zone});
 }
 for(const key of Object.keys(zones))zones[key]=round(zones[key]);
 const open=round(cells.length*step*step),area=round(lot.area);
 const clearSpan=round(largest*step);
 const classification=open<12||clearSpan<2?'Constrained':area<150?'Small':area<350?'Standard':area<750?'Spacious':
  area<1500?'Estate':area<4000?'Compound':'Exceptional';
 return {revision,status:'surveyed',parcelId:id,area,classification,clearSpan,buildings,excluded,front,open,zones,step,cells,
  corridors,selection:[id,...buildings.map(h=>h.id)]};
}
