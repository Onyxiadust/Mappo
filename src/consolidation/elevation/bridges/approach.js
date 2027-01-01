// approach · world-transformation.js
import {
  NW_LIMITS, nwCreateStructureMeter, nwDiagnosticCodeIs, nwGeoBox, nwGeoFail, nwGeoInRing, nwGeoSegmentsNear,
  nwGeometryPathHitsPolygons, nwGeometryWorldPolygons, nwRoadCentreline, nwRoadSegmentLength, nwRoadTerminalDegrees,
  nwValidateRoadCorridorContact, nwWaterLength, nwWaterStation,
} from "mappo:native";
import {
  nwAutoBridgeExtent,
} from "./refit.js";
import {
  nwRenderPlan,
} from "../render/plan.js";
import {
  nwTerrainProposal,
} from "../editing/terrain-fit.js";
import {
  nwTerrainReservation,
} from "../persistence/slope-request.js";
import {
  verifyClimb,
} from "../validation/terrain-occupancy.js";

export function bridgeHeightPreview(view,q){
 const base=view.document.project,m=nwCreateStructureMeter();
 try{
  const res=nwTerrainReservation(base,q,m);
  return nwRenderPlan(nwTerrainProposal(base,q,res,m).project);
 }catch{
  // Keep the last committed scene if unsafe. Release runs normal diagnostics.
  return null;
 }
}

export function bridgeApproach(road,es,cliffs,m){
 const waters=[],decks=[];
 for(const e of es.values()){
  m.spend();if(e.kind==='waterBody')waters.push(e);
  if(e.kind==='bridgeSpan'&&e.geometry.intervals.some(s=>{m.spend();return s.carrierId===road.id}))decks.push(e);
 }
 if(decks.length!==1||decks[0].geometry.intervals.length!==1)return;
 const deck=decks[0],a=deck.geometry.intervals[0],width=deck.payload.deckWidth;
 const ps=nwRoadCentreline(road,es),length=nwWaterLength(ps,m);
 const lo=Math.min(a.fromDistance,a.toDistance),hi=Math.max(a.fromDistance,a.toDistance);
 const fit=nwAutoBridgeExtent(ps,width,waters,m,road.id);
 if(!fit||Math.abs(fit.fromDistance-lo)>1e-8||Math.abs(fit.toDistance-hi)>1e-8)return;
 const bands=cliffs.map(e=>{m.spend();const ring=e.geometry.polygons[0].outer;
  return {id:e.id,ring,box:nwGeoBox(ring,m),rise:Math.abs(e.payload.deltaMm)/1000}});
 const crossed=bands.filter(b=>(nwGeoInRing(ps[0],b.ring,m)==='inside')!==(nwGeoInRing(ps.at(-1),b.ring,m)==='inside'));
 if(crossed.length!==1)return;
 const extra=4*crossed[0].rise-length;
 if(extra<=0)return;
 const degrees=nwRoadTerminalDegrees(es,m);
 const dry=[];
 let distance=0;
 for(let i=1;i<ps.length;i++){
  m.spend();const p=ps[i-1],q=ps[i],len=nwRoadSegmentLength(p,q);
  const u=(q.x-p.x)/len,v=(q.y-p.y)/len;
  for(const [l,r] of [[0,Math.min(len,lo-distance-.15)],[Math.max(0,hi-distance+.15),len]]){
   if(r-l<width*1.5)continue;
   dry.push({i,l,r,len,at:(d,h)=>({x:p.x+d*u-h*v||0,y:p.y+d*v+h*u||0,z:0})});
  }
  distance+=len;
 }
 dry.sort((a,b)=>(b.r-b.l)-(a.r-a.l));
 function clear(points){
  if(points.length>NW_LIMITS.path)return false;
  const candidate={...road,geometry:{...road.geometry,interior:points.slice(1,-1)}};
  try{
   verifyClimb(points,width/2,{bandId:crossed[0].id},bands,crossed[0].rise,.25,
    msg=>nwGeoFail(msg,'GEOMETRIC_CONFLICT'),m);
   for(const e of es.values()){
    m.spend();if(e.id===road.id)continue;
    if(e.kind==='road')nwValidateRoadCorridorContact(candidate,e,es,m,degrees);
    else if(e.kind==='building'&&nwGeometryPathHitsPolygons(points,road.payload.width/2,nwGeometryWorldPolygons(e,m),m))return false;
    else if(e.kind==='accessPath'){
     const line=e.geometry.points;
     for(let j=1;j<line.length;j++)for(let k=1;k<points.length;k++)
      if(nwGeoSegmentsNear(line[j-1],line[j],points[k-1],points[k],(road.payload.width+e.payload.width)/2,m))return false;
    }
   }
   // Refit with the same bank algorithm as a road edit. Reject a solution
   // that shifts a bearing or adds water anywhere outside the old deck.
   const next=nwAutoBridgeExtent(points,width,waters,m,road.id);
   if(!next)return false;
   for(const [d,t] of [[lo,next.fromDistance],[hi,next.toDistance]]){
    if(nwRoadSegmentLength(nwWaterStation(ps,d,m),nwWaterStation(points,t,m))>1e-7)return false;
   }
   return true;
  }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;return false}
 }
 for(const {i,l,r,len,at} of dry){
  const run=r-l;
  for(const f of [.5,.4,.6]){
   const add=extra+.02,major=(run+add)/2;
   const h=Math.sqrt(add*(2*run+add)*.25*(1-((f-.5)*run/major)**2));
   if(h>run*.7)continue;
   for(const side of [1,-1]){
    m.spend();const bends=[];
    if(l>0)bends.push(at(l,0));
    bends.push(at(l+run*f,side*h));
    if(r<len)bends.push(at(r,0));
    const points=ps.slice();points.splice(i,0,...bends);
    if(clear(points))return points.slice(1,-1);
   }
  }
 }
}
