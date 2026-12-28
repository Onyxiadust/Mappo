// terrain occupancy · world-geometry.js
import {nwTerrainModel} from "../terrain/preparation.js";
import {
  nwBridgeDecks, nwGeoBox, nwGeoBoxesMeet, nwGeoFail, nwGeoInRing, nwGeoPointNearSegment, nwGeoPolyBox,
  nwGeoSegment, nwGeoSegmentsNear, nwGeometryPathHitsPolygons, nwGeometryPointLocation, nwGeometryPolygonsContact,
  nwGeometryWorldPolygons, nwIsNativeWorkMeter, nwRiverLip, nwRoadCentreline, nwRoadSegmentLength,
  nwTerrainAreaInside, nwTerrainEdgeIndex, nwTerrainLineInside, nwTownTrialScan, nwWaterLength, nwWaterTerminal,
} from "mappo:native";
import {
  throughRimCorner,
} from "../roads/climb-draft.js";
import {
  worldShoulder,
} from "../render/shoulders.js";

export function continuousRoadBand(band){
 return band?.kind==='terrainBand'&&band.payload.slopePercent<=70;
}

export function slopeProperty(e){
 return e.kind==='building'||e.kind==='parcel'||e.kind==='accessPath';
}

export function groundCarrier(e){
 return e.kind==='junction'||(e.kind==='road'&&e.payload.class==='ordinary');
}

export function nwCheckTerrainOccupancy(entities,m,carried=null){
 const bands=[];
 for(const e of entities.values()){
  m.spend();
  if(e.kind==='terrainBand'){
   const polygons=e.geometry.polygons;
   bands.push({id:e.id,polygons,box:nwGeoPolyBox(polygons,m)});
  }
 }
 if(!bands.length)return;
 function check(e,box,radius,contact){
  for(const band of bands){
   m.spend();
   if((groundCarrier(e)||slopeProperty(e))&&continuousRoadBand(entities.get(band.id)))continue;
   if(nwGeoBoxesMeet(box,band.box,radius)&&contact(band.polygons)){
    nwGeoFail('terrain requires unoccupied ground','GEOMETRIC_CONFLICT',{affectedRecordIds:[band.id,e.id]});
   }
  }
 }
 function corridor(e,points,width){
  const radius=width/2;
  check(e,nwGeoBox(points,m),radius,ps=>nwGeometryPathHitsPolygons(points,radius,ps,m));
 }
 for(const e of entities.values()){
  m.spend();
  if(carried?.has(e.id)||e.kind==='junction'||e.kind==='road'&&['ordinary','ramp'].includes(e.payload.class))continue;
  switch(e.kind){
   case 'settlement':case 'region':case 'assetDefinition':case 'imageResource':case 'terrainBand':break;
   case 'junction':{
    const p=e.geometry.position;
    check(e,nwGeoBox([p],m),0,ps=>nwGeometryPointLocation(p,ps,m)!=='outside');
    break;
   }
   case 'building':case 'parcel':case 'waterBody':{
    const shape=nwGeometryWorldPolygons(e,m);
    check(e,nwGeoPolyBox(shape,m),0,ps=>nwGeometryPolygonsContact(shape,ps,m));
    break;
   }
   case 'road':corridor(e,nwRoadCentreline(e,entities),e.payload.width);break;
   case 'accessPath':corridor(e,e.geometry.points,e.payload.width);break;
   case 'bridgeSpan':
    for(const deck of nwBridgeDecks(e,entities,m)){m.spend();corridor(e,deck.points,deck.width);}
    break;
   default:nwGeoFail('unclassified terrain occupancy','UNSUPPORTED_CAPABILITY');
  }
 }
}

export function nwValidateIncline(e,entities,model,bands,m){
 const points=nwRoadCentreline(e,entities),radius=e.payload.width/2;
 const fail=reason=>nwGeoFail('Ramp: '+reason,'GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id,e.payload.startId,e.payload.endId]});
 const at=p=>model.surface({x:p.x,y:p.y},m);
 const a=at(points[0]),b=at(points.at(-1));
 if(e.payload.class==='ramp'&&bands.some(row=>continuousRoadBand(entities.get(row.id)))){
  function hard(id){
   while(id&&continuousRoadBand(entities.get(id))){m.spend();id=entities.get(id).payload.parentId}
   return id;
  }
  const left=hard(a.bandId),right=hard(b.bandId);
  if(left!==right){
   const step=[left,right].find(id=>id&&hard(entities.get(id).payload.parentId)===(id===left?right:left));
   if(!step)fail('connect only one step at a time');
   const solid=bands.filter(row=>{m.spend();return !continuousRoadBand(entities.get(row.id))});
   return verifyClimb(points,radius,{bandId:step},solid,Math.abs(entities.get(step).payload.deltaMm)/1000,.25,fail,m);
  }
 }
 if(a.kind!=='surface'||b.kind!=='surface'||a.bandId===b.bandId)fail('choose junctions on two adjacent levels');
 const child=[a,b].find(s=>s.bandId&&entities.get(s.bandId).payload.parentId===(s===a?b:a).bandId);
 if(!child)fail('connect only one step at a time');
 return verifyClimb(points,radius,child,bands,Math.abs(b.heightMm-a.heightMm)/1000,e.payload.class==='footRamp'?.5:.25,fail,m);
}

export function verifyClimb(points,radius,child,bands,rise,limit,fail,m){
 let length=0,crossings=0;
 for(let i=1;i<points.length;i++){
  m.spend();const p=points[i-1],q=points[i],box=nwGeoBox([p,q],m);
  length+=nwRoadSegmentLength(p,q);
  for(const band of bands){
   m.spend();if(!nwGeoBoxesMeet(box,band.box,radius))continue;
   const ring=band.ring;
   for(let j=0;j<ring.length;j++){
    m.spend();const c=ring[j],d=ring[(j+1)%ring.length];
    if(!nwGeoBoxesMeet(box,band.index?.edges[j]??nwGeoBox([c,d],m),radius))continue;
    if(band.id===child.bandId&&nwGeoSegment(p,q,c,d,m)==='cross'){
     crossings++;
     if(nwGeoPointNearSegment(p,c,d,radius,m)||nwGeoPointNearSegment(q,c,d,radius,m))fail('move the landing or bend clear of the rim');
     }else if(nwGeoSegmentsNear(p,q,c,d,radius,m)&&
     !(band.id===child.bandId&&throughRimCorner(p,q,ring,j,radius,m)))fail('keep the full width clear of other cliffs and corners');
   }
  }
  for(let k=1;k<i-1;k++){
   m.spend();
   if(nwGeoSegmentsNear(p,q,points[k-1],points[k],2*radius,m))fail('separate switchback legs by more than the ramp width');
  }
 }
 if(crossings!==1)fail('cross one cliff exactly once, away from its corners');

 if(rise>length*limit)fail('grade '+(100*rise/length).toFixed(1)+'% exceeds '+limit*100+'%. Use at least '+(rise/limit).toFixed(3)+' m of run');
}

// Shared by bridge admission and the public bank-height query. Include the
// full band at its rim and the graded shoulder only outside continuous bands.
export function crossingGroundMm(p,bands,m){
 let h=0;
 for(const band of bands){
  m.spend();
  const polygons=band.geometry.polygons,delta=band.payload.deltaMm;
  const where=nwGeometryPointLocation(p,polygons,m);
  if(where!=='outside')h+=delta;
  else if(continuousRoadBand(band)){
   m.spend(polygons[0].outer.length);
   h+=1000*worldShoulder({id:band.id,riseMm:delta,slopePercent:band.payload.slopePercent,polygons}).at(p.x,p.y);
  }
 }
 return h;
}

export function crossingLevels(road,span,deck,entities,bands,m){
 const route=nwRoadCentreline(road,entities),length=nwWaterLength(route,m);
 const station=d=>nwWaterTerminal(route,d,m)?length:d;
 const a=station(span.fromDistance),b=station(span.toDistance);
 const runA=Math.min(a,b),runB=length-Math.max(a,b),run=Math.abs(b-a);
 if(!run||!length)return null;
 const ground=p=>crossingGroundMm(p,bands,m)/1000;
 const bankA=ground(deck.points[0]),bankB=ground(deck.points.at(-1));
 if(road.payload.class!=='ramp'&&Math.abs(bankA-bankB)<.001)return null;
 const start=ground(route[0]),end=ground(route.at(-1));
 if(Math.abs(end-start)>length*.25+1e-9)
  nwGeoFail('The banks are too steep here. Start the road farther back to give the bridge a longer approach.','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id,deck.id]});
 const high=Math.max(bankA,bankB);
 // Prefer a level deck. Where one approach is short, distribute the
 // remaining rise across the span and the other approach.
 const at=d=>Math.max(start-.25*d,end-.25*(length-d),Math.min(high,start+.25*d,end+.25*(length-d)));
 const first=at(a),last=at(b);
 return {start,end,first,last,bankA,bankB,runA,runB,run,reverse:b<a,roadId:road.id,
  grade:100*Math.abs(last-first)/run};
}

export function nwTerrainSupports(entities,relations,model,m,buildings,narrow){
 let buildingIndex=0;
 const label=nwTerrainModel.labelMeter(m);
 const bands=model.bands.map(e=>{
  m.spend();
  const ring=e.geometry.polygons[0].outer,box=nwGeoBox(ring,m);
  // Only four validated axis-aligned edges can certify a rectangular interior.
  const rect=ring.length===4&&ring.every((p,i)=>{m.spend();const q=ring[(i+1)%4];return p.x===q.x||p.y===q.y;});
  let depth=1,parent=e.payload.parentId;
  while(parent!==null){m.spend();parent=entities.get(parent).payload.parentId;depth++;}
  // During a label check these are the exact, immutable entities of this
  // geometry pass. Classify the slope once, without caching any contacts.
  const continuous=label&&continuousRoadBand(entities.get(e.id));
  return {id:e.id,ring,box,rect,depth,continuous,cells:new Map(),index:nwTownTrialScan()?null:nwTerrainEdgeIndex(ring,box,m)};
 });
 const supports=new Map();
 function check(e,box,radius,probe,followsRoad=false){
  let deepest=null;
  const followsSlope=label&&(followsRoad||groundCarrier(e)||slopeProperty(e));
  for(const band of bands){
   m.spend();
   if(label?followsSlope&&band.continuous:
      (followsRoad||groundCarrier(e)||slopeProperty(e))&&continuousRoadBand(entities.get(band.id)))continue;
   const b=band.box;
   if(!nwGeoBoxesMeet(box,b,radius))continue;
   function conflict(){nwGeoFail(e.kind+' touches or crosses a cliff. Keep the entire footprint on one surface.','GEOMETRIC_CONFLICT',{affectedRecordIds:[band.id,e.id]});}
   const pad=radius+1e-8;
   const within=band.rect&&box.minX>b.minX+pad&&box.minY>b.minY+pad&&box.maxX<b.maxX-pad&&box.maxY<b.maxY-pad;
   // Nearby lots, houses and paths can share a containment proof. Only
   // reuse a cell if no cliff edge can intersect its entire padded box.
   // Ambiguous cells and larger objects still take the exact path.
   let inside=within;
   if(!within&&band.index&&!band.rect){
    const x=64*Math.floor((box.minX+box.maxX)/128),y=64*Math.floor((box.minY+box.maxY)/128);
    const cell={minX:x-16,minY:y-16,maxX:x+80,maxY:y+80};
    if(box.minX>cell.minX+pad&&box.maxX<cell.maxX-pad&&box.minY>cell.minY+pad&&box.maxY<cell.maxY-pad){
     const key=x+','+y;
     m.spend();
     if(!band.cells.has(key)){
      let edge=false;
      band.index.visit(cell,1e-8,()=>{edge=true;});
      band.cells.set(key,edge?null:nwGeoInRing({x,y},band.ring,m,band.index)==='inside');
     }
     const proof=band.cells.get(key);
     if(proof===false)continue;
     inside=proof===true;
    }
   }
   // The engine may reuse a private draft footprint/rim calculation only
   // after the live slope, box and cell decisions. Bridges, ramps and
   // water keep their own validators. Labels never reuse a draft check.
   if(!inside&&!(narrow&&!label?narrow(e,band,probe,conflict):probe(band,conflict)))continue;
   if(e.kind==='waterBody'&&e.payload.waterKind==='ocean')nwGeoFail('Oceans require ground outside terrain','GEOMETRIC_CONFLICT',{affectedRecordIds:[band.id,e.id]});
   if(!deepest||band.depth>deepest.depth)deepest=band;
  }
  supports.set(e.id,deepest?.id??null);
 }
 function line(e,points,width,followsRoad=false){
  const r=width/2;
  check(e,nwGeoBox(points,m),r,(band,fail)=>nwTerrainLineInside(points,r,band,m,fail),followsRoad);
 }
 for(const e of entities.values()){
  m.spend();
  switch(e.kind){
   case 'settlement':case 'region':case 'assetDefinition':case 'imageResource':case 'terrainBand':break;
   case 'junction':{
    const point=e.geometry.position;
    check(e,nwGeoBox([point],m),0,(band,fail)=>{
     const where=nwGeoInRing(point,band.ring,m,band.index);
     if(where==='boundary')fail();
     return where==='inside';
    });break;
   }
   case 'building':case 'parcel':case 'waterBody':{
    // The geometry pass just projected these buildings in entity order.
    // Reuse only this invocation's private rows. Replay each projection and
    // outer-box charge, including holes, so tight budgets fail identically.
    const row=e.kind==='building'?buildings[buildingIndex++]:null;
    let polygons,box;
    if(row&&row.id===e.id&&nwIsNativeWorkMeter(m)){
     polygons=row.polygons;box=row.box;
     for(const p of polygons){
      for(let i=0;i<p.outer.length;i++)m.spend();
      for(const hole of p.holes)for(let i=0;i<hole.length;i++)m.spend();
     }
     m.spend();
     for(const p of polygons)for(let i=0;i<p.outer.length;i++)m.spend();
    }else{
     polygons=nwGeometryWorldPolygons(e,m);box=nwGeoPolyBox(polygons,m);
    }
    const drops=[];
    check(e,box,0,(band,fail)=>{
     if(e.kind==='waterBody'&&e.payload.waterKind==='river'&&nwRiverLip(polygons,band.ring,m)){
      drops.push(band);return false;
     }
     return nwTerrainAreaInside(polygons,band,m,fail);
    });
    // A continuous descent may cross successive rims in a single valley
    // or range. Refuse an ambiguous climb back over a ridge.
    drops.sort((a,b)=>a.depth-b.depth);
    for(let i=1;i<drops.length;i++){
     m.spend();const child=entities.get(drops[i].id).payload,parent=entities.get(drops[i-1].id);
     if(child.parentId!==parent.id||Math.sign(child.deltaMm)!==Math.sign(parent.payload.deltaMm))
      nwGeoFail('River drops must follow consecutive cliffs in one downhill direction');
    }
    break;
   }
   case 'road':
    if(e.payload.class==='ordinary')line(e,nwRoadCentreline(e,entities),e.payload.width);
    else{nwValidateIncline(e,entities,model,bands,m);supports.set(e.id,e.id);}
    break;
   case 'accessPath':line(e,e.geometry.points,e.payload.width);break;
   case 'bridgeSpan':
    for(const [k,deck] of nwBridgeDecks(e,entities,m).entries()){
     m.spend();const span=e.geometry.intervals[k],carrier=entities.get(span.carrierId);
     if(carrier?.kind!=='road'){line(e,deck.points,deck.width);continue}
     if(carrier.payload.class==='footRamp')nwGeoFail('A foot ramp cannot carry a road bridge');
     if(carrier.payload.class==='ramp'){
      // The carrier itself is independently checked. Recheck its swept
      // corridor at deck width so a wider bridge cannot skim another rim.
      nwValidateIncline({...carrier,payload:{...carrier.payload,width:deck.width}},entities,model,bands,m);
     }else line(e,deck.points,deck.width,true);
     crossingLevels(carrier,span,deck,entities,model.bands,m);
    }break;
   default:nwGeoFail('unclassified terrain support','UNSUPPORTED_CAPABILITY');
  }
 }
 // Identity matters even when two disjoint terraces have the same height.
 function roadSupport(id){
  let s=supports.get(id);
  while(s&&continuousRoadBand(entities.get(s))){m.spend();s=entities.get(s).payload.parentId}
  return s;
 }
 for(const r of relations){
  m.spend();
  if((r.kind==='access-binding'||r.kind==='connection')&&
     roadSupport(r.sourceId)!==roadSupport(r.targetId))
   nwGeoFail('access endpoints require the same supporting surface','GEOMETRIC_CONFLICT',{affectedRecordIds:[r.sourceId,r.targetId]});
 }
}
