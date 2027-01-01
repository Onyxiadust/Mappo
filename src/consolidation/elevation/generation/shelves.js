// shelves · terraces.js
import {
  continuousRoadBand,
} from "../validation/terrain-occupancy.js";
import {
  generatedTerraces, terraceFit,
} from "../validation/terrace-homes.js";
import {
  nwCreateStructureMeter, nwGeometryPathHitsPolygons, nwGeometryPolygonsContact, nwOnMap, nwPlanCapacity,
  nwRoadCentreline, nwRoadLocateStation, nwShelfFrontage, placeHome,
} from "mappo:native";
import {
  nwMicroSurvey,
} from "./land-survey.js";
import {
  nwPlanningGround,
} from "./ground.js";

export function nwPlanShelves(project,q,survey,request,seed,reserve,connect){
 const world=project.world,m=nwCreateStructureMeter(),owner=world.entities.find(e=>e.kind==='settlement');
 const bands=world.entities.filter(e=>e.kind==='terrainBand'&&!continuousRoadBand(e)),water=world.entities.filter(e=>e.kind==='waterBody');
 const taken=[],districts=[],candidates=[],scanned=[],allocation=world.allocation.namespaces[0];
 const id=()=>'e:'+allocation.namespace+':'+(++allocation.highWater);
 const needs={...request};
 const corridors=[],skipped=[],build=[],guards=[],deferred=[];
 const shelfGuard=reserve?.connectedOnly?generatedTerraces(world.entities):null;
 const ledges=shelfGuard?world.entities.filter(e=>e.kind==='terrainBand').map(e=>e.geometry.polygons[0].outer):[];
 const paths=[];
 let probes=0,attempts=0;
 const climb=!!q.sharedClimbs,landings=[];
 // Within one shelf proposal only streets and buildings change. Discard
 // this cache with the proposal, including when comparing a second world.
 const probeCache=q.livingStreets||reserve?.connectedOnly?{ground:nwPlanningGround(world),support:new Map(),regionalWorld:!!reserve?.connectedOnly,fixedCount:reserve?.connectedOnly?world.entities.length:0}:null;
 let repairing=false,regional=false,search=null;
 const pending=[],blocks=[];
 let limit=Math.min(32,(climb?22:12)+Math.ceil((needs.terrace+needs.summit)/6));
 function add(kind,geometry,payload){
  const e={id:id(),kind,geometry,payload,origin:'generated'};
  world.entities.push(e);return e;
 }
 const existing=[];
 if(reserve?.connectedOnly){
  const byId=new Map(world.entities.map(e=>[e.id,e]));
  for(const e of world.entities){
   const lot=e.kind==='parcel'?e.geometry.polygons:null;
   const points=lot?lot[0].outer:e.kind==='road'?nwRoadCentreline(e,byId):e.kind==='accessPath'?e.geometry.points:null;
   if(!points)continue;
   const pad=lot?0:e.payload.width/2;
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   existing.push({lot,points,pad,l:Math.min(...xs)-pad,r:Math.max(...xs)+pad,b:Math.min(...ys)-pad,t:Math.max(...ys)+pad});
  }
 }
 const boundaries=bands.map(e=>{
  const ring=e.geometry.polygons[0].outer;
  return {ring:[...ring,ring[0]],x:ring.map(p=>p.x),y:ring.map(p=>p.y)};
 }).map(b=>({...b,l:Math.min(...b.x),r:Math.max(...b.x),b:Math.min(...b.y),t:Math.max(...b.y)}));
 function district(g,f,kind,count,localOnly=false){
  if(reserve?.connectedOnly&&(localOnly||probes>=limit))return 0;
  if(q.search?.separate&&districts.length&&districts.every(d=>d.height===g.height)&&
   districts.every(d=>d.kind!==kind))return 0;
  // A local frame aligned to the rim. An 18 by 12 seed holds a short
  // one-sided lane. Extend it only while the whole envelope stays clear.
  const u=Math.cos(f.angle),v=Math.sin(f.angle);
  const pos=(x,y)=>({x:f.x+u*x-v*y||0,y:f.y+v*x+u*y||0});
  const box=(l,r,b,t)=>[{outer:[pos(l,b),pos(r,b),pos(r,t),pos(l,t)],holes:[]}];
  function safe(rect){
   if(reserve?.withinReach&&!reserve.withinReach(f,rect[0].outer))return false;
   if(reserve?.bounds&&rect[0].outer.some(v=>!nwOnMap(reserve.bounds,v,1.3)))return false;

   if(taken.some(p=>nwGeometryPolygonsContact(p,rect,m)))return false;
   const xs=rect[0].outer.map(p=>p.x),ys=rect[0].outer.map(p=>p.y);
   const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
   for(const e of existing){
    if(e.l>r||e.r<l||e.b>t||e.t<b)continue;
    if(e.lot?nwGeometryPolygonsContact(e.lot,rect,m):nwGeometryPathHitsPolygons(e.points,e.pad,rect,m))return false;
   }
   for(const ps of corridors){
    if(ps.every(p=>p.x<l-1.3)||ps.every(p=>p.x>r+1.3)||ps.every(p=>p.y<b-1.3)||ps.every(p=>p.y>t+1.3))continue;
    if(nwGeometryPathHitsPolygons(ps,1.3,rect,m))return false;
   }
   for(const e of boundaries){
    if(e.l>r||e.r<l||e.b>t||e.t<b)continue;
    if(nwGeometryPathHitsPolygons(e.ring,0,rect,m))return false;
   }
   return !water.some(e=>nwGeometryPolygonsContact(rect,e.geometry.polygons,m));
  }
  let l=-9,r=9;
  if(!safe(box(l,r,-6,6)))return 0;
  const both=count>=3&&safe(box(l,r,-15,6));
  const bottom=both?-15:-6;
  const slots=Math.min(7,Math.ceil(count/(both?2:1)));
  for(let i=2;i<slots;i++){
   if(safe(box(l,r+9,bottom,6)))r+=9;
   else if(safe(box(l-9,r,bottom,6)))l-=9;
   else break;
  }
  const cap=Math.min(count,(r-l)/9*(both?2:1));
  const room=nwPlanCapacity(world);
  const n=Math.min(cap,Math.floor((room.freeEntities-4)/3),Math.floor((room.freeRelations-1)/4));
  if(n<1)return 0;
  const rect=box(l,r,bottom,6);
  const checkpoint=[world.entities.length,world.relations.length,allocation.highWater];
  const region=add('region',{kind:'area',z:0,polygons:rect},{role:'conceptual'});
  world.relations.push({id:id(),kind:'admin-owner',sourceId:region.id,targetId:reserve?.ownerAt?.(f)??owner.id,payload:{}});
  const points=[l+1.4,r-1.4].map(x=>({...pos(x,-4.4),z:0}));
  const [a,b]=points.map(position=>add('junction',{kind:'point',position},{}));
  const road=add('road',{kind:'path',interior:[]},{class:'ordinary',rights:'public',width:2.4,startId:a.id,endId:b.id});
  const d={kind,height:g.height,support:g.id,region:region.id,road:road.id,center:pos((l+r)/2,-4.4),homes:n,coarse:g.coarse};
  if(reserve){
   // Protect frontage on both sides while the street still has no parcels.
   const side=[box(l+.3,r-.3,-2.9,5.6)[0].outer];
   if(both)side.push(box(l+.3,r-.3,-14.4,-5.9)[0].outer);
   d.connected=false;
   for(let i=0;i<n;i++){
    const x=l+4.5+9*(both?Math.floor(i/2):i),sign=both&&i%2?-1:1;
    side.push([pos(x,-4.4+sign*1.2),pos(x,-4.4+sign*2.8)]);
   }
   if(!localOnly&&probes<limit){
    probes++;
    const net=connect(project,{districts:[d]},q.roadGrade,guards.concat(side),climb||repairing,repairing,regional,probeCache);
    attempts+=net.attempts;
    if(!d.connected){
     world.entities.length=checkpoint[0];world.relations.length=checkpoint[1];allocation.highWater=checkpoint[2];
     deferred.push({g,f});
     skipped.push({center:d.center,kind,height:g.height,reason:'No validated approach within search limits'});
     return 0;
    }
    // Only streets appended for this district belong to its branch.
    d.branch=world.entities.slice(checkpoint[0]).filter(e=>e.kind==='road').map(e=>e.id);
    if(repairing)d.repaired=true;
    if(regional)d.linked=true;
    paths.push(...net.paths);
    const map=new Map(world.entities.map(e=>[e.id,e]));
    for(const path of net.paths)for(const leg of path.legs){
     const ps=nwRoadCentreline(map.get(leg.id),map);
     corridors.push(ps);
     if((climb||q.repairPass)&&leg.grade)landings.push(ps[0],ps.at(-1));
    }
   }
   guards.push(...side);
  }
  if(q.repairPass&&d.connected)blocks.push({g,f,l,r,both});
  taken.push(rect);
  const index=districts.length;
  function populate(){
   function home(c,style,design,street){
    if(shelfGuard){
     const m=nwCreateStructureMeter(),{station,entry,rotation,parcel,path}=c;
     const at=nwRoadLocateStation(street,station.distance,station.side,road.payload.width,1e-6,m);
     const transform={...entry,z:0,rotation};
     const site={transform,station,path,plot:parcel,owner:region.id,segment:at.segment+1,road:{points:street,width:road.payload.width}};
     const fit=terraceFit(site,design,shelfGuard,m,ledges);
     if(!fit){d.homes--;needs[kind]++;return false;}
     if(fit.pose!==transform){
      const {x,y,z,rotation}=fit.pose;
      Object.assign(c,{entry:{x,y},rotation,station:fit.station,path:[{x,y,z},...(fit.bend?[fit.bend]:[]),fit.foot],setback:Math.hypot(x-fit.foot.x,y-fit.foot.y)});
      design={holes:[],wings:[],...fit.shape};
     }
    }
    placeHome(world,{...c,r:road},region,style,null,false,design);
    return true;
   }
   if(q.fittedFrontage){
    const fit=(flow,shape=0)=>nwShelfFrontage({shape,reclaim:q.reclaimYards,living:q.livingStreets,l,r,n,both,pos,kind,flow,seed:seed+Math.imul(index+1,2654435761),
     ring:bands.find(b=>b.id===g.id).geometry.polygons[0].outer,m});
    // Compare complete rows without mutating the occupied draft.
    const clear=row=>row&&!row.lots.some(c=>corridors.some(ps=>nwGeometryPathHitsPolygons(ps,1.2,c.parcel,m)));
    let winner=null;
    if(q.reclaimYards){
     const profiles=both?[1,-1,2,-2]:[2,1];
     for(const shape of profiles){
      const option=fit(true,shape);
      if(option&&(!winner||option.merit>winner.merit)&&clear(option))winner=option;
     }
     if(winner)d.yardScore=winner.merit;
    }
    const row=winner||(!q.reclaimYards&&q.architectShelves&&(fit(true,1)||fit(true,-1)||fit(true,2)))||
     (q.inhabitedValley&&fit(true))||fit(false);
    if(winner||clear(row)){
     road.geometry.interior=row.points.slice(1,-1);
     d.frontage=row.lots.filter(c=>home(c,0,c.design,row.points)).map(({form,frontage,setback,entry})=>({form,width:frontage,setback,entry}));
     d.bends=road.geometry.interior.length;
     return;
    }
   }
   for(let i=0;i<n;i++){
    const sign=both&&i%2?-1:1,x=l+4.5+9*(both?Math.floor(i/2):i);
    const station={kind:'roadStation',distance:x-l-1.4,side:sign>0?'left':'right'};
    const terminal=nwRoadLocateStation(points,station.distance,station.side,2.4,1e-6,m);
    if(typeof terminal==='string')throw Error('No valid shelf entrance.');
    const entry=pos(x,-4.4+sign*2.8);
    // Use the exact native station projection for an axis-aligned doorway.
    if(v===0)entry.x=terminal.point.x;
    const parcel=box(x-4.2,x+4.2,sign>0?-2.9:-14.4,sign>0?5.6:-5.9);
    const style=(seed+index*7+i)%3;
    const w=3.1+style*.22,h=kind==='summit'?6.5:5.9;
    const corners=[[-w,0],[w,0]];
    if(style===1)corners.push([w,h-2],[w-2,h-2],[w-2,h]);
    else if(style===2)corners.push([w,h],[1,h],[1,h-2],[-1,h-2],[-1,h]);
    else corners.push([w,h]);
    corners.push([-w,h]);
    const design={outer:corners.map(([x,y])=>({x,y})),holes:[],wings:[],height:(kind==='summit'?7:4)+style};
    home({station,entry,rotation:Math.atan2(v*sign,u*sign)||0,parcel,
     path:[{...entry,z:0},{...terminal.point,z:0}]},style,design,points);
   }
  }
  if(reserve)build.push(populate);else populate();
  districts.push(d);
  return n;
 }
 const anchors=survey.sites.filter(s=>s.height>0&&s.approach);
 // For the competing terrain, prefer a stack of adjoining benches
 // near the valley network over two isolated, individually easy climbs.
 const compact=q.consolidate&&q.rebuilding;
 const streets=compact?world.entities.filter(e=>e.kind==='junction').map(e=>e.geometry.position):[];
 const close=(p,list)=>list.reduce((d,v)=>Math.min(d,Math.hypot(v.x-p.x,v.y-p.y)),360);
 const ridges=compact?anchors.filter(s=>s.type==='summit').map(s=>s.approach.to):[];
 // Prefer the same inhabited stretch of valley on both tiers when
 // building the second challenger. Keep all route and slope checks.
 const core=compact&&q.reform&&q.gather&&streets.length?{
  x:streets.reduce((n,p)=>n+p.x,0)/streets.length,
  y:streets.reduce((n,p)=>n+p.y,0)/streets.length
 }:null;
 const proximity=p=>close(p,streets)+(needs.summit?close(p,ridges)*.65:0)+
  (core?Math.hypot(core.x-p.x,core.y-p.y)*.85:0);
 // Target adjoining terraces and summits first. Each local survey can
 // also recover neighboring ledges that had no coarse square.
 const queue=[];
 for(const type of ['terrace','summit']){
  if(!needs[type])continue;
  const cost=s=>s.approach.distance+(compact?proximity(s.approach.to)*.75:0);
  const ranked=anchors.filter(s=>s.type===type).sort((a,b)=>cost(a)-cost(b)||b.score-a.score);
  for(const [i,s] of ranked.entries())queue.push({p:s.approach.to,rank:climb&&type==='terrace'&&needs.summit>needs.terrace?i+1:i});
 }
 for(const s of anchors)queue.push({p:s.approach.to,rank:1000+s.approach.distance});
 // Start on an actual summit and follow its parent bands down. The
 // micro survey resolves coarse anchors to the native terrain IDs.
 const royal=q.search?.ascent,parents=new Map(bands.map(e=>[e.id,e.payload.parentId]));
 const spine=new Set();
 if(royal){
  const ground=nwPlanningGround(world);
  const summits=anchors.filter(s=>s.type==='summit'&&s.height>q.rise).map(s=>{
   const p=s.approach.to,chain=[];
   for(let id=ground.at(p).bandId;id;id=parents.get(id))chain.push(id);
   return {p,chain,rank:close(p,streets)+s.approach.distance*.35-chain.length*(royal===1?64:16)-Math.min(20,s.cells.length)};
  }).sort((a,b)=>a.rank-b.rank);
  const top=summits[0];
  if(top){
   for(const id of top.chain)spine.add(id);
   queue.push({p:top.p,rank:-500});
   for(const s of anchors){
    const p=s.approach.to,i=top.chain.indexOf(ground.at(p).bandId);
    if(i>0)queue.push({p,rank:-400+i*25+Math.min(24,Math.hypot(p.x-top.p.x,p.y-top.p.y)/40)});
   }
  }
 }
 queue.sort((a,b)=>a.rank-b.rank);
 for(const {p} of queue){
  if(scanned.length>=(climb?12:8)||!needs.terrace&&!needs.summit)break;
  if(scanned.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<75))continue;
  scanned.push(p);
  const scan=nwMicroSurvey(world,q,p,'after','estate',survey);
  for(const g of scan.sites)if(g.height>0&&needs[g.type]){
   for(const f of g.fits)candidates.push({g,f,score:(spine.has(g.id)?300:0)+f.score+Math.min(g.area,900)/900-(compact?close(f,streets)*.8:0)});
  }
  candidates.sort((a,b)=>reserve?Number(b.g.type==='summit')-Number(a.g.type==='summit')||b.score-a.score:b.score-a.score);
  let rankedAt=-1;
  for(let i=0;i<candidates.length;i++){
   // After each new climb, choose the next footprint by walking distance
   // to its landings. The route search still proves actual connectivity.
   if(climb&&landings.length&&rankedAt!==landings.length){
    rankedAt=landings.length;
    const rest=candidates.splice(i);
    for(const c of rest){
     c.distance=Math.min(...landings.map(p=>Math.hypot(p.x-c.f.x,p.y-c.f.y)));
     if(royal){
      if(spine.has(c.g.id))c.distance-=180;
      if(districts.some(d=>parents.get(d.support)===c.g.id||parents.get(c.g.id)===d.support))c.distance-=240;
      if(districts.some(d=>d.support===c.g.id))c.distance+=160;
     }
     if(compact)c.distance+=.68*close(c.f,districts.map(d=>d.center))+.32*close(c.f,streets);
    }
    rest.sort((a,b)=>Number(b.g.type==='summit')-Number(a.g.type==='summit')||a.distance-b.distance||b.score-a.score);
    candidates.push(...rest);
   }
   const {g,f}=candidates[i];
   if(!needs[g.type])continue;
   if(reserve&&probes<limit&&skipped.some(s=>s.height===g.height&&Math.hypot(s.center.x-f.x,s.center.y-f.y)<24))continue;
   if(q.repairPass&&probes>=limit){pending.push({g,f});continue}
   const spread=royal===1&&g.type==='terrace'&&spine.size>2;
   const count=spread?Math.min(needs.terrace,Math.max(4,Math.ceil(request.terrace/(spine.size-1)))):needs[g.type];
   needs[g.type]-=district(g,f,g.type,count);
  }
  candidates.length=0;
 }
 if(reserve){
  if(q.repairPass&&(needs.summit||needs.terrace)){
   repairing=true;
   const start=probes;
   limit=probes+56;
   const sites=[],seen=[],rejected=new Map();
   const high=new Set(bands.map(e=>e.payload.parentId));
   const level=new Map(),valley=world.entities.slice(0,reserve.base).filter(e=>e.kind==='junction').map(e=>e.geometry.position);
   const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
   // Revisit proven supports first. Add leaf bands overlooked by the
   // coarse survey, ranked by climb height and distance to public roads.
   for(const d of districts)if(needs[d.kind])sites.push({p:d.center,rank:-500});
   for(const p of landings)sites.push({p,rank:needs.terrace?-300:520});
   for(const e of bands){
    const h=(level.get(e.payload.parentId)??0)+e.payload.deltaMm/1000;
    level.set(e.id,h);
    const type=high.has(e.id)?'terrace':'summit';
    if(h<=0||!needs[type])continue;
    const ring=e.geometry.polygons[0].outer;
    const p={x:ring.reduce((n,v)=>n+v.x,0)/ring.length,y:ring.reduce((n,v)=>n+v.y,0)/ring.length};
    const near=Math.min(...valley.map(v=>dist(v,p)));
    if(near<560)sites.push({p,rank:near+h*5+(type==='terrace'&&needs.summit?250:0)});
   }
   sites.sort((a,b)=>a.rank-b.rank);
   let unsupported=0,rotations=0,infill=0;
   // Test neighboring strips on proven ground before paying for a
   // distant new climb. Every offset needs the same support and a full
   // envelope test. Each connected block gets at most two route trials.
   const ground=nwPlanningGround(world);
   let cursor=0;
   function neighbors(){
    while(cursor<blocks.length&&probes<limit&&cursor<20){
     const {g,f,l,r,both}=blocks[cursor++];
     if(!needs[g.type])continue;
     const u=Math.cos(f.angle),v=Math.sin(f.angle),mid=(l+r)/2;
     const budget=Math.min(limit,probes+2);
     for(const [x,y,turn] of [[mid,23,.10],[mid,both?-23:-14,-.10],[r+11,0,.08],[l-11,0,-.08],
       [mid,14,Math.PI],[mid,both?-24:-15,Math.PI],[r+14,4,Math.PI/2],[l-14,4,-Math.PI/2]]){
      if(probes>=budget||!needs[g.type])break;
      const p={x:f.x+x*u-y*v||0,y:f.y+x*v+y*u||0};
      const at=ground.at(p);
      if(at.wet||at.bandId!==g.id)continue;
      const before=probes;
      const n=district(g,{...p,angle:f.angle+turn},g.type,needs[g.type]);
      if(probes>before)rotations++;
      needs[g.type]-=n;infill+=n;
     }
    }
   }
   neighbors();
   for(const {p} of sites){
    if(!needs.summit&&!needs.terrace||seen.length>=18||probes>=limit)break;
    if(seen.some(v=>dist(p,v)<46))continue;
    seen.push(p);
    const scan=nwMicroSurvey(world,q,p,'after','estate',survey);
    const options=[];
    for(const g of scan.sites)if(g.height>0&&needs[g.type])for(const f of g.fits){
     const near=Math.min(...landings.map(t=>dist(f,t)),...valley.map(t=>dist(f,t)));
     options.push({g,f,rank:near+g.height*3-Math.min(f.clearance,24)*2});
    }
    if(!options.length)unsupported++;
    options.sort((a,b)=>a.rank-b.rank);
    for(const {g,f} of options){
     if(!needs[g.type]||probes>=limit)continue;
     for(const angle of [f.angle,f.angle+Math.PI,f.angle+Math.PI/2]){
      if((rejected.get(g.id)??0)>=6||probes>=limit)break;
      const prior=probes;
      const placed=district(g,{...f,angle},g.type,needs[g.type]);
      if(probes>prior&&angle!==f.angle)rotations++;
      if(placed){needs[g.type]-=placed;rejected.set(g.id,0);neighbors();break}
      if(probes>prior)rejected.set(g.id,(rejected.get(g.id)??0)+1);
     }
    }
   }
   search={infill,windows:seen.length,unsupported,rotations,tries:probes-start,
    limited:!!(needs.summit||needs.terrace)&&(seen.length>=18||probes>=limit||[...rejected.values()].some(n=>n>=6))};
   if(q.mountainLinks&&(needs.summit||needs.terrace)){
    regional=true;
    const remaining=needs.summit+needs.terrace,prior=probes;
    limit=probes+26;
    // Give the original candidate sites first
    // refusal. Reuse the original orientation and lot envelope.
    for(const list of [pending,deferred.slice()])for(const {g,f} of list){
     if(probes>=prior+6||!needs.summit&&!needs.terrace)break;
     if(needs[g.type])needs[g.type]-=district(g,f,g.type,needs[g.type]);
    }
    const retried=remaining-needs.summit-needs.terrace;
    // Try a complete street across the middle of each usable shelf,
    // then fill parallel streets outwards from a proven approach.
    const centers=[];
    for(const e of bands){
     const height=level.get(e.id),type=high.has(e.id)?'terrace':'summit';
     if(!needs[type]||height<=0)continue;
     const ring=e.geometry.polygons[0].outer;
     const x=ring.reduce((n,v)=>n+v.x,0)/ring.length,y=ring.reduce((n,v)=>n+v.y,0)/ring.length;
     const near=Math.min(...valley.map(v=>dist(v,{x,y})));
     if(near>600)continue;
     const known=districts.some(d=>d.support===e.id);
     centers.push({g:{id:e.id,height,type,coarse:false},x,y,rank:known?-1:near+height*6});
    }
    centers.sort((a,b)=>a.rank-b.rank);
    for(const {g,x,y} of centers){
     if(probes>=limit||!needs.summit&&!needs.terrace)break;
     if(!needs[g.type])continue;
     const begin=probes;
     for(const shift of [0,-22,22,-36,36]){
      if(probes>=limit||!needs[g.type])break;
      if(probes>=begin+2&&!districts.some(d=>d.support===g.id))break;
      for(const angle of [0,Math.PI/2,Math.PI/4,-Math.PI/4]){
       const p={x:x-shift*Math.sin(angle),y:y+shift*Math.cos(angle)};
       if(ground.at(p).bandId!==g.id)continue;
       const prev=probes;
       const n=district(g,{...p,angle},g.type,needs[g.type]);
       needs[g.type]-=n;
       if(probes>prev)break;
      }
     }
    }
    // A broad terrace can pass close to town while its centroid is far
    // outside the allowed reach. Sample parallel to the outer rim on
    // the occupied (left) side, 13 m in for the 12 m starter lane.
    // Use only remaining route trials and the normal full district checks.
    if(reserve.connectedOnly&&reserve.withinReach&&needs.terrace&&probes<limit&&q.search?.rims){
     let samples=2048;
     const strips=[];
     surveyRims:for(const e of bands){
      if(!high.has(e.id))continue;
      const ring=e.geometry.polygons[0].outer;
      for(const [i,a] of ring.entries()){
       const b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y;
       const length=Math.hypot(dx,dy),steps=Math.ceil(length/24);
       for(let j=0;j<steps;j++){
        if(!samples--)break surveyRims;
        const t=(j+.5)/steps;
        const f={x:a.x+t*dx-13*dy/length||0,y:a.y+t*dy+13*dx/length||0};
        if(!reserve.withinReach(f,[f]))continue;
        const at=ground.at(f);
        if(at.wet||at.bandId!==e.id||at.heightMm<=0)continue;
        const g={id:e.id,height:at.heightMm/1000,type:'terrace',coarse:false};
        f.angle=Math.atan2(dy,dx);
        strips.push({g,f,rank:close(f,valley)+g.height*3});
       }
      }
     }
     strips.sort((a,b)=>a.rank-b.rank);
     for(const {g,f} of strips){
      if(!needs.terrace||probes>=limit)break;
      const n=district(g,f,'terrace',needs.terrace);
      needs.terrace-=n;
      if(n){reserve.usedRim=true;neighbors();}
     }
    }
    search.retriedHomes=retried;
    search.links=remaining-needs.terrace-needs.summit;
    search.linkTrials=probes-prior;
    search.limited=!!(needs.summit||needs.terrace);
   }
   for(const {g,f} of pending)if(needs[g.type])needs[g.type]-=district(g,f,g.type,needs[g.type],true);
  }
  // If the search exhausted its windows, allow previously rejected
  // approaches to host local-only lots after rechecking all reservations.
  for(const {g,f} of deferred)if(needs[g.type])needs[g.type]-=district(g,f,g.type,needs[g.type],true);
  const legs=paths.flatMap(p=>p.legs);
  const routes={paths,attempts,connected:districts.filter(d=>d.connected).length,homes:districts.reduce((n,d)=>n+(d.connected?d.homes:0),0),
   passes:legs.filter(e=>e.pass).length,ramps:legs.filter(e=>e.grade).length,grade:Math.max(0,...legs.map(e=>e.grade)),
   switchbacks:legs.filter(e=>e.switchback).length,bridges:legs.filter(e=>e.bridge).length};
  Object.assign(reserve,{corridors,populate(){
   for(const fn of build)fn();
   routes.homes=districts.reduce((n,d)=>n+(d.connected?d.homes:0),0);
  }});
  return {districts,unmet:needs,scans:scanned.length,routes,...(search?{search}:{}),reservations:{skipped,probes,limit,blocked:0,
   metres:legs.reduce((sum,l)=>sum+l.length,0),records:world.entities.length-reserve.base}};
 }
 return {districts,unmet:needs,scans:scanned.length};
}
