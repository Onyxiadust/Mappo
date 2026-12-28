import {nwCivicSites} from './civilized-world.js';
import {nwWorldLot,nwRuralPlot,nwWorldProperty,nwWorldDistricts,nwWorldWing,nwPropertyDocument} from './world-properties.js';
// The parcel survey supplies the exact front segment and facing. Derive the
// door and final path endpoint from the native station, never a rounded edge.
import {nwDiversityWord} from './engine/town-generator.js';
import {nwRoadLocateStation,nwRoadSegmentLength,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwGeometrySegmentsNear} from './engine/world-geometry.js';
import {nwPosePoint} from './engine/world-pose.js';
import {nwCreateStructureMeter,nwWorldCapacity} from './engine/world-structure.js';
import {NwDiagnosticError,nwDiagnosticCodeIs,nwIsCandidateRefusal,nwGetDiagnostic} from './engine/world-diagnostic.js';
import {nwAutomaticTown,nwStartGeneration} from './generation-foundation.js';

function nwHouseSite(road,segment,side,mid,draw,lot,designed=false){
 const m=nwCreateStructureMeter(),ps=road.points;
 let distance=mid;
 for(let i=1;i<segment;i++)distance+=nwRoadSegmentLength(ps[i-1],ps[i]);
 const station={kind:'roadStation',distance,side:side>0?'left':'right'};
 const end=nwRoadLocateStation(ps,distance,station.side,road.width,1e-6,m);
 if(typeof end==='string'||end.segment!==segment-1)return null;
 const {point,normal}=end,rotation=Math.atan2(-normal.x,normal.y)||0;
 // Designed urban sites take their footprint and setback from
 // nwWorldLot and the architect. Keep the same station and fallback
 // height without constructing a discarded generic house first.
 if(designed)return {road,segment,station,transform:{rotation},height:4+Math.floor(draw('height')*7),
  path:[null,{x:point.x||0,y:point.y||0,z:0}],owner:lot.owner,center:lot.center};
 let setback,span,depth;
 if(lot){
  const [a,b,c,d]=lot.polygons[0].outer;
  // Use the narrower end of the tapered lot and leave a margin on all sides.
  span=Math.min(nwRoadSegmentLength(a,b),nwRoadSegmentLength(c,d))-.8;
  depth=(d.x-a.x)*normal.x+(d.y-a.y)*normal.y;
  setback=1.45+draw('yard')*(depth-4)*.28;
  // The survey starts 0.65 m from the road. Keep 0.55 m at the rear.
  depth=depth+.65-setback-.55;
 }else{
  setback=4+draw('yard')*11;
  span=7+draw('span')*10;depth=7+draw('depth')*9;
 }
 const w=span*(.76+.22*draw('width'))/2,h=depth*(.72+.26*draw('length'));
 const shape=draw('plan'),corners=[[-w,0],[w,0]];
 if(w>3&&h>5&&shape<.32)corners.push([w,h*.6],[w*.18,h*.6],[w*.18,h],[-w,h]);
 else if(w>3&&h>5&&shape<.56)corners.push([w,h],[-w*.18,h],[-w*.18,h*.55],[-w,h*.55]);
 else if(w>4&&h>7&&shape<.8)corners.push([w,h],[w*.35,h],[w*.35,h*.57],[-w*.35,h*.57],[-w*.35,h],[-w,h]);
 else corners.push([w,h],[-w,h]);
 const outer=corners.map(([x,y])=>({x,y}));
 const entry={x:point.x+setback*normal.x||0,y:point.y+setback*normal.y||0,z:0};
 const transform={...entry,rotation};
 return {road,segment,station,transform,outer,height:4+Math.floor(draw('height')*(lot?7:4)),
  path:[entry,{x:point.x||0,y:point.y||0,z:0}],owner:lot?.owner,center:lot?.center};
}

// Rural houses use ordinary regional roads. Sample by travel distance so
// a bend or a split does not by itself attract another house.
function nwRuralSites(city,world,p){
 const {plan,summary}=city,sites=[];
 const decks=new Set(world.entities.filter(e=>e.kind==='bridgeSpan').flatMap(e=>e.geometry.intervals.map(v=>v.carrierId)));
 const serial=e=>Number(e.id.split(':').at(-1));
 const roads=plan.roads.map(road=>({road,n:serial(road)})).sort((a,b)=>a.n-b.n).map(row=>row.road);
 const regional=roads.slice(0,roads.length-summary.local.streets).filter(r=>!summary.towns?.roads.includes(r.id));
 // Broad phase for a rural house and its path. Keep the original route
 // objects so only the chosen frontage segment is exempt from access checks.
 function bounds(points,pad){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(const {x,y} of points){l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
  return {l:l-pad,r:r+pad,b:b-pad,t:t+pad};
 }
 const areaBox=e=>({area:e,...bounds(e.polygons.flatMap(q=>q.outer),0)});
 const barriers=plan.areas.filter(e=>['settlement','waterBody','terrainBand'].includes(e.kind)).map(areaBox);
 const occupied=p.regionPlan.town?plan.areas.filter(e=>['parcel','building'].includes(e.kind)).map(areaBox):[];
 const routes=[...roads,...plan.paths.filter(e=>e.kind==='bridgeSpan'||p.regionPlan.town&&e.kind==='accessPath')]
  .map(road=>({road,...bounds(road.points,road.width/2)}));
 function clear(s){
  const m=nwCreateStructureMeter(),outer=s.outer.map(q=>nwPosePoint(q,s.transform)),poly=[{outer,holes:[]}];
  if(outer.some(q=>Math.abs(q.x)>=p.width/2||Math.abs(q.y)>=p.height/2))return false;
  if(sites.some(t=>Math.hypot(t.transform.x-s.transform.x,t.transform.y-s.transform.y)<60))return false;
  const path=s.path,box=bounds([...outer,...path],.5+1e-8);
  const far=a=>a.l>box.r||a.r<box.l||a.t<box.b||a.b>box.t;
  for(const a of occupied){
   if(far(a))continue;
   if(nwGeometryPolygonsContact(poly,a.area.polygons,m)||nwGeometryPathHitsPolygons(path,.5,a.area.polygons,m))return false;
  }
  for(const obstacle of barriers){
   if(far(obstacle))continue;
   const area=obstacle.area;
   if(area.kind!=='terrainBand'){
    if(nwGeometryPolygonsContact(poly,area.polygons,m)||nwGeometryPathHitsPolygons(path,.5,area.polygons,m))return false;
   }else{
    const ring=area.polygons[0].outer;
    if(nwGeometryPathHitsPolygons([...ring,ring[0]],0,poly,m)||
     ring.some((q,i)=>nwGeometrySegmentsNear(path[0],path[1],q,ring[(i+1)%ring.length],.5,m)))return false;
   }
  }
  for(const route of routes){
   if(far(route))continue;
   const r=route.road;
   if(nwGeometryPathHitsPolygons(r.points,r.width/2,poly,m))return false;
   for(let i=1;i<r.points.length;i++){
    if(r===s.road&&i===s.segment)continue;
    if(nwGeometrySegmentsNear(path[0],path[1],r.points[i-1],r.points[i],r.width/2+.5,m))return false;
   }
  }
  return true;
 }
 for(const r of regional){
  if(r.incline||decks.has(r.id))continue;
  let n=0;
  const draw=k=>nwDiversityWord(p.regionPlan.buildingSeed,'buildings','rural:'+serial(r)+':'+n,k)/4294967296;
  const living=p.regionPlan.town==='living';
  let at=draw('start')*(living?80:175);
  for(let i=1;i<r.points.length;i++){
   const len=nwRoadSegmentLength(r.points[i-1],r.points[i]);
   while(at<len){
    if(at>1&&len-at>1){
     const side=draw('side')<.5?1:-1;
     for(const sign of [side,-side]){
      const s=nwHouseSite(r,i,sign,at,draw);
      if(!s)continue;
      const candidate=p.regionPlan.architecture?nwRuralPlot(s,draw):s;
      if(clear(candidate)){sites.push(candidate);break;}
      if(p.regionPlan.architecture){
       const compact=nwRuralPlot(s,draw,true);
       if(clear(compact)){sites.push(compact);break;}
      }
     }
    }
    // Pair homesteads along approaches, then leave open country.
    at+=living&&n%2===0?64+draw('spacing')*24:100+draw('spacing')*200;n++;
   }
   at-=len;
  }
 }
 // Revisit otherwise empty approaches after the spaced-out farm pass.
 // Try one compact holding near the middle of each open stretch.
 if(nwAutomaticTown(p.regionPlan.town)&&p.regionPlan.density[0]>0){
  const used=new Set(sites.map(s=>s.road.id));
  for(const r of regional){
   if(r.incline||decks.has(r.id)||used.has(r.id))continue;
   const draw=k=>nwDiversityWord(p.regionPlan.buildingSeed,'buildings','infill:'+serial(r),k)/4294967296;
   search:for(let i=1;i<r.points.length;i++){
    const length=nwRoadSegmentLength(r.points[i-1],r.points[i]);
    if(length<60)continue;
    for(const t of [.5,.25,.75])for(const sign of [1,-1]){
     const s=nwHouseSite(r,i,sign,length*t,draw);
     if(!s)continue;
     const plot=p.regionPlan.architecture?nwRuralPlot(s,draw,true):s;
     if(clear(plot)){sites.push({...plot,recovered:true});break search;}
    }
   }
  }
 }
 return sites;
}

export function nwWorldBuildings(city,p,selected,capacity,replan=null){
 const source=JSON.parse(new TextDecoder().decode(city.bytes)),world=source.project.world;
 const pipeline=nwStartGeneration('landscape',p);
 const architecture=p.regionPlan.architecture,urban=[];
 const base=world.allocation.namespaces[0],ns=base.namespace;
 const districts=architecture?nwWorldDistricts(city,p):null;
 for(const {lot,index,expand} of selected){
  const draw=k=>nwDiversityWord(p.regionPlan.buildingSeed,'buildings','town:'+index,k)/4294967296;
  const s=nwHouseSite(lot.road,lot.segment,lot.side,lot.mid,draw,lot,architecture);
  if(s){
   const parcelId='e:'+ns+':'+(base.highWater-2*(capacity-index)-1);
   const site={...(architecture?nwWorldLot(s,lot,parcelId):s),index};
   if(expand){
    site.design=nwWorldProperty(site,districts,p);
    if(site.design?.record.requested&&!site.design.grand)expand(wide=>{
     const next=nwHouseSite(wide.road,wide.segment,wide.side,wide.mid,draw,wide,true);
     if(!next)return false;
     const alternative={...nwWorldLot(next,wide,parcelId),index};
     const design=nwWorldProperty(alternative,districts,p);
     if(!design||(!design.grand&&design.shape.wings.length<=site.design.shape.wings.length))return false;
     Object.assign(site,alternative,{design,expanded:true});
     return true;
    });
   }
   urban.push(site);
  }
 }
 if(p.formatVersion===27){
  for(const s of urban)if(!Object.hasOwn(s,'design'))s.design=nwWorldProperty(s,districts,p);
  nwCivicSites(urban,city,p,(s,civic)=>nwWorldProperty(s,districts,p,civic));
 }
 const rural=city.refill?[]:nwRuralSites(city,world,p).map((s,i)=>({...s,index:capacity+i+1}));
 // The survey is already interleaved by settlement. Space countryside
 // sites through that order so a constrained world can still serve both.
 const sites=[];
 for(let i=0,j=0;i<urban.length||j<rural.length;){
  if(i<urban.length&&(j===rural.length||i/urban.length<(j+.5)/rural.length))sites.push(urban[i++]);
  else sites.push(rural[j++]);
 }
 // An empty selection returns the pre-parcel archive. Reserve the same
 // address range for its skipped lots before numbering rural buildings.
 const start=base.highWater+(selected.length?0:capacity*2);
 const id=(s,i)=>'e:'+ns+':'+(start+(s.index-1)*5+i);
 // Allocate each successive wing in its own row of addresses. Skipping
 // a lot in another town cannot renumber a surviving wing or rural parcel.
 const span=capacity+rural.length;
 const extra=(s,i)=>'e:'+ns+':'+(start+(4+i)*span+s.index);
 let highRow=0;
 if(architecture)for(const s of sites){
  if(!Object.hasOwn(s,'design'))s.design=nwWorldProperty(s,districts,p);
  highRow=Math.max(highRow,1+2*(s.design?.shape.wings.length??0));
  if(!s.owner)s.parcelId=extra(s,1);
 }
 // Adjusted lots retain their parcel IDs through all capacity retries.
 // Resolve each position once against the unchanged survey prefix.
 let parcelIndex;
 if(sites.some(s=>s.expanded)){
  parcelIndex=new Map();
  world.entities.forEach((e,i)=>{if(e.kind==='parcel')parcelIndex.set(e.id,i);});
 }
 let simple=false;
 function build(n){
  const entities=world.entities.slice(),relations=world.relations.slice(),counts=city.summary.parcels.counts.map(()=>0);
  let outside=0,highWater=base.highWater,wings=0,compounds=0,estates=0,signs=0;
  const rows=[],propertyDesigns=new Map(city.propertyDesigns),labels=new Map(),landmarks=new Set(),frontage=new Map();
  const civilization=p.formatVersion===27?counts.map(()=>({uses:{},landmarks:[]})):null;
  for(const s of sites.slice(0,n)){
   const house=id(s,1),path=id(s,2);
   highWater=Math.max(highWater,start+s.index*5);
   const design=simple?null:s.design;
   let shape=design?.shape??s;
   if(architecture&&!design){
    const w=(s.width-1)/2,h=s.depth-2;
    shape={height:s.height,outer:[{x:-w,y:0},{x:w,y:0},{x:w,y:h},{x:-w,y:h}]};
   }
   if(architecture&&!s.owner){
    entities.push({id:s.parcelId,kind:'parcel',origin:'generated',geometry:{kind:'area',z:0,polygons:s.plot},payload:{role:'independent'}});
   }
   if(s.expanded){
    const i=parcelIndex.get(s.parcelId),lot=entities[i];
    entities[i]={...lot,geometry:{...lot.geometry,polygons:s.plot}};
   }
   const main={id:house,kind:'building',origin:'generated',
    geometry:{kind:'localArea',polygons:[{outer:shape.outer,holes:shape.holes??[]}],transform:s.transform},
    payload:{functionalClass:'access-required',height:shape.height,ports:[{key:'entry',point:{x:0,y:0},role:'entrance'}]}};
   entities.push(main);
   if(architecture){
    if(p.regionPlan.town&&s.owner&&!design?.civic&&!design?.grand&&!shape.wings?.length&&!design?.record?.trade)
     frontage.set(house,{parcel:s.parcelId,region:s.owner,street:s.road.id,center:s.center});
    const members=[main];
    propertyDesigns.set(house,{lot:s.parcelId,use:design?.civic||design?.record?.trade||'',district:s.local?.name});
    if(design?.label){main.payload.label=design.label;labels.set(house,design.label);signs++;}
    if(civilization&&s.owner){
     const town=civilization[s.center-1],name=s.local.name;
     town.uses[name]=(town.uses[name]??0)+1;
     if(design?.civic){town.landmarks.push(design.civic);landmarks.add(house);}
    }
    if(design?.grand)estates++;
    if(shape.wings?.length)compounds++;
    for(const [k,wing] of (shape.wings??[]).entries()){
     const e=nwWorldWing(wing,extra(s,2+2*k),s.transform,architecture.labels);
     propertyDesigns.set(e.id,{lot:s.parcelId,use:wing.key});
     members.push(e);entities.push(e);wings++;
     if(s.owner)relations.push({id:extra(s,3+2*k),kind:'admin-owner',sourceId:e.id,targetId:s.owner,payload:{}});
    }
    const record=design?.record??{material:'tile',profile:'gabled',family:'cottage',auxiliaries:[]};
    rows.push({record,members,parcelId:s.parcelId,plot:s.plot,road:s.road});
   }
   entities.push({id:path,kind:'accessPath',origin:'generated',geometry:{kind:'freePath',points:s.path},payload:{width:1,rights:'public'}});
   if(s.owner){
    counts[s.center-1]++;
    relations.push({id:id(s,3),kind:'admin-owner',sourceId:house,targetId:s.owner,payload:{}});
   }else outside++;
   relations.push({id:id(s,4),kind:'access-binding',sourceId:house,targetId:path,payload:{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'}});
   relations.push({id:id(s,5),kind:'connection',sourceId:path,targetId:s.road.id,payload:{sourcePort:{kind:'endpoint',end:'end'},targetPort:s.station,mode:'pedestrian'}});
  }
  const buildings={count:n,counts,rural:outside,available:urban.length+rural.length};
  if(nwAutomaticTown(p.regionPlan.town))buildings.recovered=sites.slice(0,n).filter(s=>s.recovered).length;
  if(civilization)buildings.civilization=civilization;
  if(architecture){
   highWater=start+(5+highRow)*span;
   Object.assign(buildings,{wings,compounds,estates,signs,expanded:sites.slice(0,n).filter(s=>s.expanded).length,simplified:rows.filter(r=>r.record.family==='cottage').length,families:[...new Set(rows.map(r=>r.record.family))]});
  }
  const result={...city,recipe:p,summary:{...city.summary,buildings}};
  if(!n)return result;
  // Present canonical order to the archive validator. Native sorting
  // algorithms charge different comparison counts on interleaved IDs.
  const order=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;

  const next={...world,entities,relations,allocation:{...world.allocation,namespaces:[{...base,highWater}]}};
  if(architecture){
   const cap=nwWorldCapacity(next);
   if(entities.length>cap.entities||relations.length>cap.relations)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Property record capacity');
  }
  const doc=architecture?nwPropertyDocument(source,next,rows):{...source,project:{...source.project,world:next}};
  entities.sort(order);relations.sort(order);
  const {bytes,planning,view}=pipeline.admit(doc,host=>{
   const s=sites[0],t=s.transform;
   const move=host.previewMove({targetId:id(s,1),dx:-.02*Math.sin(t.rotation)||0,dy:.02*Math.cos(t.rotation)||0});
   host.applyMove(move,move.effects.map(e=>e.id));
  });
  return {...result,bytes,planning,plan:view.plan,...(frontage.size?{frontage}:{}),...(architecture?{propertyCanvas:doc.canvas,worldId:world.id,propertyLabels:labels,propertyDesigns,...(civilization?{landmarks}:{})}:{})};
 }
 const limits=nwWorldCapacity(world);
 let room=limits.relations-world.relations.length,limit=0;
 for(const s of sites){room-=s.owner?3:2;if(room<0)break;limit++;}
 let lo=0,hi=Math.min(limit,Math.floor((limits.entities-world.entities.length)/2)),best;
 // A simpler design changes the candidate, not the number of sites.
 // Retry the same count once before spending work on smaller prefixes.
 let retry=false;
 for(let n=hi;lo<hi;n=retry?n:Math.ceil((lo+hi)/2)){
  retry=false;
  try{best=build(n);lo=n;}
  catch(e){
   if(nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED')){
    if(architecture&&!simple){simple=true;retry=!!p.regionPlan.town;continue;}
    if(replan){
     const alternative=replan();
     if(alternative)return alternative;
     replan=null;
    }
    hi=n-1;
   }
   else if(nwIsCandidateRefusal(e)){
    const ids=new Set(nwGetDiagnostic(e).affectedRecordIds);
    const i=sites.findIndex(s=>ids.has(id(s,1))||ids.has(id(s,2))||
     (architecture&&(ids.has(s.parcelId)||s.design?.shape.wings.some((_,k)=>ids.has(extra(s,2+2*k))))));
    if(i>=lo&&sites[i].design&&!simple){sites[i].design=null;retry=!!p.regionPlan.town;continue;}
    if(i<lo){hi=n-1;continue;}
    sites.splice(i,1);hi--;
   }else throw e;
  }
 }
 return best??build(0);
}
