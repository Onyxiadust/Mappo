// mountains · mountains.js
import {
  NW_APP_VERSION, nwTaggedDraft, nwApplyCharacter, nwAppearanceDocumentCapabilities, nwAutomaticTown, nwCheckPaint, nwCheckWorldBox,
  nwClassifyOccupiedArea, nwCreateStructureMeter, nwDeluge, nwDiagnosticCodeIs, nwDiversityWord,
  nwDryEarth, nwEarthKind, nwEmptyProject, nwFitWorldOutlines, nwGeoBox, nwGeoBoxesMeet, nwGeoFail,
  nwGeoPolyBox, nwGeometryPathHitsPolygons, nwGeometryPointLocation, nwGeometryWorldPolygons, nwIsCandidateRefusal,
  nwLedgerMeasure, nwLandscapeSeeds, nwMountainBands, nwPopulatedRegion, nwPosePoint, nwRegionalStages, nwSecureNamespace,
  nwSettlementHomes, nwReadGenerationDocument, nwStartGeneration, nwStudioOwners, nwStudioSummary, nwSurveyTerrain, nwTerrainDraftSteps, nwWaterways,
  nwWorldPreset,
} from "mappo:native";
import {
  balancedHome, checkGeneratedHomes, generatedTerraces, terraceGuard,
} from "../validation/terrace-homes.js";

export function trimTerraceLots(world,skip=null){
 const es=world.entities,bands=es.filter(e=>e.kind==='terrainBand');
 if(!bands.length)return 0;
 const m=nwCreateStructureMeter(),gap=.8;
 const near=terraceGuard(bands,m,gap,true);
 const lots=es.filter(e=>e.kind==='parcel'&&e.origin==='generated'&&!skip?.has(e.id)&&near(e));
 if(!lots.length)return 0;
 const homes=es.filter(e=>e.kind==='building').map(e=>{
  const ps=nwGeometryWorldPolygons(e,m);
  return {ps,box:nwGeoPolyBox(ps,m)};
 }).sort((a,b)=>a.box.minX-b.box.minX);
 const rims=bands.map(e=>{
  const ring=e.geometry.polygons[0].outer;
  return {box:nwGeoBox(ring,m),edges:ring.map((a,i)=>{
   const b=ring[(i+1)%ring.length];
   return {a,b,box:nwGeoBox([a,b],m)};
  })};
 });
 const area=r=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p.x*q.y-q.x*p.y},0);
 function clip(r,dist){
  const out=[];
  for(let i=0;i<r.length;i++){
   const p=r[i],q=r[(i+1)%r.length],u=dist(p),v=dist(q);
   if(u>=0)out.push(p);
   if(u*v<0){
    const t=u/(u-v);
    out.push({x:p.x+t*(q.x-p.x)||0,y:p.y+t*(q.y-p.y)||0});
   }
  }
  return out;
 }
 let changed=0;
 for(const lot of lots){
  const land=lot.geometry.polygons,box=nwGeoPolyBox(land,m),members=[];
  for(const h of homes){
   m.spend();
   if(h.box.minX>box.maxX)break;
   if(nwGeoBoxesMeet(box,h.box)&&nwClassifyOccupiedArea(h.ps,land,m)==='contained')members.push(h.ps);
  }
  const keep=members.flatMap(ps=>ps.flatMap(p=>p.outer));
  let ring=land[0].outer;
  const nearby=rims.filter(r=>nwGeoBoxesMeet(box,r.box,gap)).flatMap(r=>r.edges.filter(e=>nwGeoBoxesMeet(box,e.box,gap)));
  for(const {a,b} of nearby){
   if(!nwGeometryPathHitsPolygons([a,b],gap,[{outer:ring,holes:[]}],m))continue;
   // First parallel the cliff. At a bend its infinite extension can
   // cut through a house, so also consider planes through either tip.
   let best=null,score=0;
   function plane(x,y){
    m.spend();
    const len=Math.hypot(x,y);
    if(len<1e-8)return;
    x/=len;y/=len;
    const dot=p=>x*(p.x-a.x)+y*(p.y-a.y);
    const offset=Math.max(0,dot(b))+gap+.01;
    if(keep.some(p=>dot(p)<offset+.12))return;
    const next=clip(ring,p=>dot(p)-offset);
    const size=area(next);
    if(size>score){best=next;score=size;}
   }
   plane(a.y-b.y,b.x-a.x);plane(b.y-a.y,a.x-b.x);
   if(!best){
    for(const p of keep){
     plane(p.x-a.x,p.y-a.y);plane(p.x-b.x,p.y-b.y);
    }
    for(const ps of members)for(const {outer:r} of ps)for(let i=0;i<r.length;i++){
     const p=r[i],q=r[(i+1)%r.length];
     plane(p.y-q.y,q.x-p.x);plane(q.y-p.y,p.x-q.x);
    }
   }
   if(best)ring=best;
  }
  const contains=r=>members.every(ps=>nwClassifyOccupiedArea(ps,[{outer:r,holes:[]}],m)==='contained');
  // Blunt acute points left where the cliff meets a side fence.
  for(let i=ring.length-1;i>=0;i--){
   const tip=ring[i],a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];
   const u=Math.hypot(a.x-tip.x,a.y-tip.y),v=Math.hypot(b.x-tip.x,b.y-tip.y);
   if((a.x-tip.x)*(b.x-tip.x)+(a.y-tip.y)*(b.y-tip.y)<.56*u*v)continue;
   const back=(p,t)=>({x:tip.x+t*(p.x-tip.x)||0,y:tip.y+t*(p.y-tip.y)||0});
   for(const scale of [.65,.45,.25,.12]){
    const d=Math.min(u,v)*scale;
    if(d<.7)break;
    const next=ring.slice();
    next.splice(i,1,back(a,d/u),back(b,d/v));
    if(contains(next)){ring=next;break;}
   }
  }
  // Remove short stubs only if the trimmed yard still holds every wing.
  for(let i=ring.length-1;i>=0&&ring.length>3;i--){
   const p=ring[i],q=ring[(i+1)%ring.length];
   if(Math.hypot(p.x-q.x,p.y-q.y)>.45)continue;
   const simpler=ring.filter((_,j)=>j!==i);
   if(contains(simpler))ring=simpler;
  }
  const polygons=[{outer:ring,holes:[]}];
  const geometry={...lot.geometry,polygons};
  if(!contains(ring)||near({...lot,geometry}))nwGeoFail('This lot needs more room beside the cliff.','GEOMETRIC_CONFLICT',{affectedRecordIds:[lot.id]});
  lot.geometry=geometry;changed++;
 }
 return changed;
}

export function* nwRegionalSteps(base,p,cache,tune){
 // A new admitted terrain draft can share a recipe and even a world ID
 // with a previous shoreline. Invalidate every dependent snapshot together.
 if(cache&&cache.terrain!==base){
  const token=cache.token;
  for(const k of Object.keys(cache))delete cache[k];
  Object.assign(cache,{terrain:base,token});
 }
 // Keep the numeric draft index alive through the final fit. It is
 // released at every yield and cannot be shared between concurrent jobs.
 const result=yield* nwTerrainDraftSteps(finish());
 if(!result.characterProfiles)return nwTaggedDraft(result);
 yield [96,'Fitting shops and settlement architecture'];
 const styled=nwApplyCharacter(result,null,null,null,generatedTerraces);
 checkGeneratedHomes(styled.world);
 return styled.city;
 function* finish(){
  const city=yield* nwRegionalStages(base,p,cache,tune);
  yield [94,'Checking the finished world','Verifying settlement ownership'];
  // Trimming and placement replace geometry on these records only.
  // Detached shells protect the preceding frozen revision and its retries.
  const input=nwReadGenerationDocument(city),source=input.project.world;
  const world={...source,entities:source.entities.map(e=>
   e.kind==='building'||e.kind==='parcel'||e.kind==='accessPath'||e.kind==='settlement'?{...e}:e)};
  const doc={...input,project:{...input.project,world}};
  nwCheckWorldBox(world,p);
  nwCheckPaint(doc,p);
  if(city.summary.buildings){
   checkGeneratedHomes(world);
   // A cover reroll may change the palette, never the original owner
   // graph. Match the complete, unmodified world before reusing counts.
   // Final clipping, admission and all terrain checks still run.
   const survey=p.formatVersion===28&&cache?.wildSurvey;
   const key=survey&&JSON.stringify([world,p.regionPlan]);
   const prior=survey&&survey.members?.key===key?survey.members:null;
   const counts=prior?.counts??nwSettlementHomes(world,nwCreateStructureMeter());
   const empty=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>Number(a.id.split(':').at(-1))-Number(b.id.split(':').at(-1)))
    .flatMap((e,i)=>counts.get(e.id)?[]:[i+1]);
   if(empty.length)throw Error('No legal building fit at settlement '+empty.join(', ')+'. Choose fewer sites, move a pin or reroll settlements. Every settlement needs at least one building.');
   const ownership=prior?structuredClone(prior.ownership):nwStudioOwners(world);
   const trace=nwLedgerMeasure.generation;
   if(prior&&trace)trace.layoutReuse=1;
   // The roster and plan match, including all building, driveway and
   // terrain geometry. Reapply only the changed shapes from the last
   // successful fit. A new palette may have a different admission cost.
   // On refusal repeat the original search and its normal fallback.
   if(prior?.changes?.length){
    const saved=[];
    try{
     for(const [i,g] of prior.changes){
      const e=world.entities[i];saved.push([e,e.geometry]);e.geometry=structuredClone(g);
     }
     const {bytes,view,planning}=nwStartGeneration('landscape',p).admit(doc);
     if(trace)trace.fitReuse=1;
     return {...city,bytes,plan:view.plan,planning,ownership,summary:nwStudioSummary(city.summary,world,counts),
      ...(city.wilderness?{wilderness:{...city.wilderness,project:doc.project}}:{})};
    }catch(error){
     for(const [e,g] of saved)e.geometry=g;
     if(!nwIsCandidateRefusal(error)&&!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))throw error;
    }
   }
   const original=survey&&world.entities.map(e=>e.geometry);
   const trimmed=trimTerraceLots(world);
   const adjusted=fitStreetPlacements(doc,p);
   const summary=nwStudioSummary(city.summary,world,counts);
   if(survey){
    const changes=[];
    // A declined placement can depend on the available archive budget.
    // Cache the layout only if placement itself was accepted.
    if(adjusted)world.entities.forEach((e,i)=>{
     if(original[i]!==e.geometry)changes.push([i,e.geometry]);
    });
    survey.members={key,counts,ownership:structuredClone(ownership),changes:structuredClone(changes)};
   }
   if(!trimmed&&!adjusted)return {...city,ownership,summary};
   const {bytes,view,planning}=adjusted??nwStartGeneration('landscape',p).admit(doc);
   return {...city,bytes,plan:view.plan,planning,ownership,summary,...(city.wilderness?{wilderness:{...city.wilderness,project:doc.project}}:{})};
  }
  trimTerraceLots(world);
  // With buildings deliberately switched off, retain the exact planning
  // boundaries and ownership hierarchy as regions, including on reset.
  for(const e of world.entities)if(e.kind==='settlement'){
   e.kind='region';e.payload={role:'conceptual'};
  }
  const {bytes,view,planning}=nwStartGeneration('landscape',p).admit(doc);
  return {...city,bytes,plan:view.plan,planning,...(city.wilderness?{wilderness:{...city.wilderness,project:doc.project}}:{})};
 }
}

export function fitStreetPlacements(doc,p,retained=null){
 const plan=p.regionPlan,a=plan.architecture;
 if(!a||!a.variety||a.family!=='auto'||a.charter||plan.town&&!nwAutomaticTown(plan.town))return null;
 const world=doc.project.world,es=world.entities,undo=[];
 try{
  const by=new Map(es.map(e=>[e.id,e])),links=new Map(),rows=new Map(),lots=[],homes=[];
  const m=nwCreateStructureMeter(),guard=generatedTerraces(es);
  for(const r of world.relations)if(r.kind==='access-binding'||r.kind==='connection')links.set(r.sourceId,r);
  for(const e of es){
   if(e.kind==='parcel'){
    const ps=e.geometry.polygons;
    lots.push({ps,box:nwGeoPolyBox(ps,m),members:[]});
   }
   if(e.kind==='building')homes.push(e);
  }
  // Skip shared yards. A separate shed or courtyard wing must never
  // lose its space to the principal house.
  lots.sort((a,b)=>a.box.minX-b.box.minX);
  // Prefix upper bounds are monotonic even for very wide shared lots.
  // Preserve the original first-match order and skipped work charges.
  let end=-Infinity;
  const right=lots.map(l=>end=Math.max(end,l.box.maxX));
  for(const e of homes){
   const t=e.geometry.transform;
   if(!t)continue;
   let lot;
   let lo=0,hi=right.length;
   while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(right[mid]<t.x)lo=mid+1;else hi=mid;
   }
   if(lo&&lo<=m.snapshot().remaining)m.spend(lo);else lo=0;
   for(let i=lo;i<lots.length;i++){
    const l=lots[i];
    m.spend();
    if(l.box.minX>t.x)break;
    if(l.box.maxX<t.x||l.box.minY>t.y||l.box.maxY<t.y)continue;
    if(nwGeometryPointLocation(t,l.ps,m)==='inside'){lot=l;lot.members.push(e);break;}
   }
   const path=by.get(links.get(e.id)?.targetId),join=links.get(path?.id),port=join?.payload.targetPort;
   if(!lot||path?.kind!=='accessPath'||port?.kind!=='roadStation')continue;
   const key=join.targetId+'/'+port.side;
   if(!rows.has(key))rows.set(key,[]);
   const points=path.geometry.points,foot=points.at(-1),run=Math.hypot(t.x-foot.x,t.y-foot.y);
   rows.get(key).push({e,path,lot,foot,t,run,station:port.distance});
  }
  for(const row of rows.values()){
   row.sort((u,v)=>u.station-v.station);
   const near=(i,j)=>row[j]&&Math.abs(row[i].station-row[j].station)<=28&&
    Math.abs(row[i].run-row[j].run)<.56&&Math.cos(row[i].t.rotation-row[j].t.rotation)>.998;
   const score=i=>Number(!!near(i,i+1))+Number(!!near(i,i-1));
   const order=row.map(({e,station},i)=>{
    const draw=tag=>nwDiversityWord(plan.buildingSeed,'buildings',e.id.split(':').at(-1)+'/'+station,'place-'+tag)/4294967296;
    return {i,draw,rank:score(i)+draw('rank')};
   }).sort((u,v)=>v.rank-u.rank);
   for(const {i,draw} of order){
    const item=row[i],{e,path,t,lot,run,foot}=item;
    if(!score(i)||lot.members.length!==1||retained?.has(e.id)||e.origin!=='generated'||path.origin!=='generated'||
       e.payload.assetDefinitionId||e.payload.imageResourceId||e.payload.ports.length!==1||
       e.payload.ports[0].point.x!==0||e.payload.ports[0].point.y!==0||
       path.geometry.points.length!==2||run>5||draw('share')>a.variety/70)continue;
    const angle=(draw('side')<.5?-1:1)*(4+draw('angle')*4)*Math.PI/180;
    const shift=.9+draw('yard')*1.25;
    const radius=path.payload.width/2;
    const trial=nwCreateStructureMeter();
    const fence=lot.ps[0].outer;
    // Leave the street attachment fixed. An angled entrance needs a
    // short normal segment at each end of the path.
    search:for(const move of [shift,shift*.58,-.5]){
     const length=run+move;
     if(length<1.32||row.some((other,j)=>i!==j&&Math.abs(other.station-item.station)<28&&Math.abs(length-other.run)<.32))continue;
     for(const turn of [angle,-angle,angle*.55,-angle*.55,0]){
      const rotation=Math.atan2(Math.sin(t.rotation+turn),Math.cos(t.rotation+turn))||0;
      const leg=turn?Math.min(1.1,length*.45):0;
      if(turn&&leg<=radius+.12)continue;
      const bend=turn?{...nwPosePoint({x:0,y:leg},{...foot,rotation:t.rotation}),z:t.z}:foot;
      const door={...nwPosePoint({x:0,y:length-leg},{...bend,rotation}),z:t.z};
      const points=turn?[door,bend,foot]:[door,foot];
      const geometry={...e.geometry,transform:{...door,rotation}},next={...e,geometry};
      const start=trial.snapshot().spent,ps=nwGeometryWorldPolygons(next,trial);
      const work=trial.snapshot().spent-start;
      if(nwClassifyOccupiedArea(ps,lot.ps,trial)!=='contained'||
         nwGeometryPathHitsPolygons([...fence,fence[0]],.22,ps,trial)||
         guard(next,null,trial,{ps,work})||guard.drive(points,path.payload.width,trial))continue;
      undo.push([e,e.geometry],[path,path.geometry]);
      e.geometry=geometry;path.geometry={...path.geometry,points};
      item.run=length;
      break search;
     }
    }
   }
  }
  if(!undo.length)return null;
  return nwStartGeneration('landscape',p).admit(doc);
 }catch(error){
  for(const [e,geometry] of undo)e.geometry=geometry;
  if(!nwIsCandidateRefusal(error)&&!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))throw error;
  return null;
 }
}

export function varyStreetHomes(world,plan,retained=null){
 const a=plan.architecture;
 if(!a||a.family!=='auto'||!a.variety||!a.complexity||a.charter||
    plan.town&&!nwAutomaticTown(plan.town))return 0;
 const links=new Map(),rows=new Map();
 for(const r of world.relations)if(r.kind==='access-binding'||r.kind==='connection')links.set(r.sourceId,r);
 for(const e of world.entities){
  if(e.kind!=='building'||e.payload.functionalClass!=='access-required')continue;
  const route=links.get(links.get(e.id)?.targetId),port=route?.payload.targetPort;
  if(port?.kind!=='roadStation')continue;
  const key=route.targetId+':'+port.side;
  if(!rows.has(key))rows.set(key,[]);
  const {polygons}=e.geometry,ring=polygons[0].outer;
  const rect=polygons.length===1&&!polygons[0].holes.length&&ring.length===4;
  rows.get(key).push({e,ring,rect,at:port.distance});
 }
 let count=0;
 for(const row of rows.values()){
  row.sort((u,v)=>u.at-v.at);
  const adjacent=(i,j)=>row[j]?.rect&&Math.abs(row[j].at-row[i].at)<=28;
  const score=i=>Number(adjacent(i,i-1))+Number(adjacent(i,i+1));
  const choices=[];
  for(const [i,{e,ring,rect}] of row.entries()){
   if(!rect||!score(i)||retained?.has(e.id)||e.origin!=='generated'||e.payload.assetDefinitionId||
      e.payload.imageResourceId||e.payload.ports.length!==1||e.payload.ports[0].point.y!==0)continue;
   const [l,r,b,c]=ring;
   if(l.y!==0||r.y!==0||l.x!==c.x||r.x!==b.x||b.y!==c.y||l.x>=0||r.x<=0)continue;
   const w=r.x-l.x,d=b.y;
   if(w*d<18.5||Math.min(w,d)<3.5)continue;
   // Allocation namespaces change between runs. Seed from the station
   // and local serial only, never from a random world identifier.
   const key=e.id.split(':').at(-1)+'/'+row[i].at;
   const draw=tag=>nwDiversityWord(plan.buildingSeed,'buildings',key,tag)/4294967296;
   if(draw('street-share')>=Math.min(1,a.variety/75))continue;
   choices.push({i,rank:score(i)+draw('street-rank')+.18*Math.min(1,w*d/48),w,d,draw});
  }
  const used=new Map();
  for(const {i,w,d,draw} of choices.sort((x,y)=>y.rank-x.rank)){
   if(!score(i))continue;
   const {e,ring}=row[i],left=ring[0].x,right=ring[1].x;
   const pt=(x,y)=>({x:x||0,y:y||0}),front=ring.slice(0,2);
   const drop=Math.min(d-2.55,d*(.34+.1*draw('step')));
   const inset=Math.min(w-2.55,w*(.32+.1*draw('return')));
   if(drop<1||inset<1)continue;
   const h=d-drop;
   const options=[];
   function offer(kind,back){
    const outline={outer:[...front,...back],holes:[]};
    if(!balancedHome(outline))return;
    const repeat=[-2,-1,1,2].some(k=>used.get(i+k)===kind);
    options.push({kind,outline,weight:draw('rear-'+kind)-(repeat?2:0)+(kind>=2?.38:0)});
   }
   offer(0,[pt(right,h),pt(right-inset,h),pt(right-inset,d),pt(left,d)]);
   offer(1,[pt(right,d),pt(left+inset,d),pt(left+inset,h),pt(left,h)]);
   if(a.complexity>=45&&w>=5.4&&d>=4.6){
    const side=.23*w;
    offer(2,[pt(right,h),pt(right-side,h),pt(right-side,d),pt(left+side,d),pt(left+side,h),pt(left,h)]);
   }
   if(a.complexity>=65&&w>=7.8&&d>=6){
    const wing=.34*w;
    offer(3,[pt(right,d),pt(right-wing,d),pt(right-wing,h),pt(left+wing,h),pt(left+wing,d),pt(left,d)]);
   }
   const pick=options.sort((u,v)=>v.weight-u.weight)[0];
   if(!pick)continue;
   e.geometry={...e.geometry,polygons:[pick.outline]};
   row[i].rect=false;used.set(i,pick.kind);count++;
  }
 }
 return count;
}

export function* nwCompleteRegion(base,p,cache,tune){
 const city=yield* nwPopulatedRegion(base,p,cache,tune);
 if(!city.summary.buildings)return city;
 const input=nwReadGenerationDocument(city),source=input.project.world;
 // Vary only replaces a building's geometry. Outline fitting replaces
 // the entity array on this private world, leaving its source untouched.
 const world={...source,entities:source.entities.map(e=>e.kind==='building'?{...e}:e)};
 const doc={...input,project:{...input.project,world}};
 const varied=varyStreetHomes(doc.project.world,p.regionPlan);
 if(!nwFitWorldOutlines(doc.project.world,p,city,null,true)&&!varied)return city;
 const {bytes,view,planning}=nwStartGeneration('landscape',p).admit(doc);
 return {...city,bytes,plan:view.plan,planning};
}

export function* nwTerrainSteps(recipe,tune,terrainOnly=false,cache=null){
 yield [1,'Shaping the terrain'];
 const p=nwWorldPreset(recipe);
 // One detached pair per Studio session. Never retain a generated archive,
 // identity or admission result here. Older terrain formats take the cold path.
 const reuse=cache&&[15,16,17].includes(p.formatVersion);
 // Validated terrain and water records have scalar fields. A preset's
 // object order, display name and seed locks do not shape its geography.
 // Keep every other field, including any future physical settings.
 const physical=record=>Object.keys(record).sort().filter(k=>k!=='locked').map(k=>[k,record[k]]);
 const landKey=reuse&&JSON.stringify([physical({...nwDryEarth(p),name:null}),
  tune.peaks,tune.height,tune.steepness,tune.cluster]);
 const prior=reuse&&cache.geography?.landKey===landKey?cache.geography:null;
 const bands=prior?structuredClone(prior.bands):nwMountainBands(p,tune);
 let hydrology=null,waterKey=null;
 if(p.formatVersion===17){
  yield [terrainOnly?35:4,'Tracing waterways',bands.length+' elevation bands'];
  waterKey=reuse&&JSON.stringify([physical(p.water),
   tune.length,tune.winding,tune.branching,tune.lakeSize,tune.lakePosition]);
  hydrology=prior?.waterKey===waterKey?structuredClone(prior.hydrology):nwWaterways(p,bands,tune);
 }
 if(reuse&&(!prior||prior.waterKey!==waterKey))
  cache.geography={landKey,waterKey,bands:prior?.bands??structuredClone(bands),hydrology:structuredClone(hydrology)};
 yield [terrainOnly?65:7,'Checking terrain and water'];
 if(!hydrology)return nwBuildLandscape(p,bands,null,tune);
 // Archive validation and the editor survey have independent work
 // meters. Keep the longest admissible prefix, including any parent
 // channel before its tributaries. Never change the terrain.
 const {waters,report}=hydrology;
 let lo=0,hi=waters.length,fit=null;
 while(lo<=hi){
  const n=hi===waters.length?hi:Math.floor((lo+hi)/2);
  const rows=waters.slice(0,n),counts={river:0,lake:0,ocean:0};
  for(const row of rows)counts[row.waterKind]++;
  try{
   fit=nwBuildLandscape(p,bands,{waters:rows,report:{...report,counts,
    reason:n===waters.length?report.reason:'Native validation work budget reached.'}},tune);
   lo=n+1;
  }catch(e){
   if(!n||!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
   hi=n-1;
  }
 }
 return fit;
}

export function worldGradients(p,bands,tune){
 if(!bands.length||p.formatVersion!==17)return [];
 const draw=(i,k)=>nwDiversityWord(p.seed,'districts','relief:'+i,k)/4294967296;
 const form=nwEarthKind(p),hills=form==='hills'||form==='plains',mountains=form==='mountains'||form==='range';
 const cliffs=new Set(),result=[],bias=(tune.steepness??0)/100;
 const share=(hills?.09:mountains?.36:.26)*(1+.42*bias);
 const count=bands.length===1?(draw(0,'face')<share?1:0):
  Math.min(Math.max(1,bands.length-2),Math.max(hills?0:1,Math.round(bands.length*share)));
 // Grow scarps outward from the roots, keeping both broad slopes
 // and contiguous stepped ridges. Never orphan a hard inner ledge.
 const children=new Map(),available=[];
 for(const [i,b] of bands.entries()){
  if(b.parent===null)available.push(i);
  else{
   if(!children.has(b.parent))children.set(b.parent,[]);
   children.get(b.parent).push(i);
  }
 }
 const ranks=bands.map((b,i)=>draw(i,'scarp')-(b.parent===null?0:.24));
 while(available.length&&cliffs.size<count){
  available.sort((a,b)=>ranks[b]-ranks[a]||b-a);
  const id=available.pop();cliffs.add(id);
  available.push(...(children.get(id)??[]));
 }
 let gentle=false,steep=false;
 for(const [i,b] of bands.entries()){
  if(cliffs.has(i))continue;
  const chance=(hills?.15:mountains?.57:b.parent!==null?.4:.2)+bias*.14;
  const sharp=gentle&&(!steep||draw(i,'grade')<chance);
  const t=draw(i,'slope');
  if(sharp){result[i]=60+Math.floor(t*11);steep=true}
  else{result[i]=Math.floor(t*(gentle?53:28));gentle=true}
 }
 return result;
}

export function nwBuildLandscape(p,bands,hydrology,tune={}){
 const slopes=worldGradients(p,bands,tune);
 const pipeline=nwStartGeneration('landscape',p);
 const ns=nwSecureNamespace(),project=nwEmptyProject(nwSecureNamespace(),ns,p.name);
 const id=i=>'e:'+ns+':'+(i+1);
 project.world.entities=bands.map(({name,outer,parent,deltaMm},i)=>({
  id:id(i),kind:'terrainBand',origin:'generated',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
  payload:{name,deltaMm,parentId:parent===null?null:id(parent),...(slopes[i]!=null?{slopePercent:slopes[i]}:{})}
 }));
 const waters=hydrology?hydrology.waters:p.formatVersion===16?nwDeluge(p,bands):[];
 const channels=new Map();
 for(const {name,waterKind,geometry,channel} of waters){
  const key=id(project.world.entities.length);
  if(channel)channels.set(key,{...channel,base:geometry.polygons});
  project.world.entities.push({id:key,kind:'waterBody',origin:'generated',geometry,payload:{name,waterKind}});
 }
 nwCheckWorldBox(project.world,p);
 const ground=pipeline.ground(project);
 project.world.allocation.namespaces[0].highWater=project.world.entities.length;
 const {settlement,terraces}=pipeline.settle(project,p,ground);
 const time=new Date().toISOString();
 const doc=nwAppearanceDocumentCapabilities({format:'mappo-project',formatVersion:1,appVersion:NW_APP_VERSION,
  createdAt:time,savedAt:time,documentId:'d:'+nwSecureNamespace(),project},nwCreateStructureMeter());
 const {bytes,view,planning}=pipeline.admit(doc);
 const {plan,document}=view,b=plan.bounds;
 const size=Math.ceil(Math.max(b.maxX-b.minX,b.maxY-b.minY)/20);
 const survey=nwSurveyTerrain(document.project,{x:Math.floor((b.maxX+b.minX)/2)-10*size,
  y:Math.floor((b.maxY+b.minY)/2)-10*size,size,cols:20,rows:20});
 const summary={...(hydrology?{water:hydrology.report}:{}),seeds:nwLandscapeSeeds(p),bands:bands.length,flow:null,clearSquares:survey.counts.clear,
  routeMetres:0,ramps:0,districts:0,squares:0,requestedSquares:0,properties:0,requestedProperties:0,estates:0,requestedEstates:0};
 return {bytes,planning,plan,survey,bands,channels,recipe:p,flow:null,route:null,settlement,terraces,summary,worldId:document.project.world.id};
}
