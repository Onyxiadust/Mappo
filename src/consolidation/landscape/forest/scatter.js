// forest · scatter
import {
  nwTerrainDraftKey, NW_LIMITS, NW_SCATTER_CURRENT, NW_SCATTER_RADII, NW_SCATTER_SALTS, nwBridgeDecks, nwCreateStructureMeter,
  nwGeometryPointLocation, nwGeometryWorldPolygons, nwScatterDistance, nwResolveImagery, nwRoadCentreline, nwScatterFail, nwScatterShapeBounds,
  nwScatterShapeCircle, nwScatterStampBounds, nwScatterStream, nwValidateScatterState,
} from "mappo:native";
import {
  nwForestRims,
} from "./clearance.js";

export const nwGroveSurvey={active:null};

export function nwEvaluateScatter(state,project,m=nwCreateStructureMeter(),palette=null,plantCells=null,opening=false){
 const summary=nwValidateScatterState(state,project,m,palette),entities=new Map(project.world.entities.map(e=>[e.id,e])),obstacles=[],grid=new Map(),wide=[],CELL=64;let candidates=0;const instances=[];
 const protectedIds=new Set();for(const l of project.world.policies.locks){m.spend();protectedIds.add(l.targetId);}for(const r of project.world.policies.rules){m.spend();if(r.decision==='deny')protectedIds.add(r.targetId);}
 for(const r of project.world.relations){m.spend();if(protectedIds.has(r.id)){protectedIds.add(r.sourceId);protectedIds.add(r.targetId);}}
 const usesLegacy=state.sources.some(s=>s.algorithm==='grid-jitter-1'),usesCurrent=state.sources.some(s=>s.algorithm===NW_SCATTER_CURRENT);
 function addObstacle(shape,kind,protectedFlag,radii=null){const row={shape,kind,radii,protected:protectedFlag,bounds:nwScatterShapeBounds(shape,m)};obstacles.push(row);const b=row.bounds,x0=Math.floor(b.x0/CELL),x1=Math.floor(b.x1/CELL),y0=Math.floor(b.y0/CELL),y1=Math.floor(b.y1/CELL);if((x1-x0+1)*(y1-y0+1)>4096){wide.push(row);return;}for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){m.spend();const k=x+':'+y;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(row);}}
 for(const e of project.world.entities){m.spend();let shape,kind=e.kind;if(kind==='bridgeSpan'){for(const deck of nwBridgeDecks(e,entities,m))addObstacle({kind:'stroke',points:deck.points,radius:deck.width/2},'road',protectedIds.has(e.id));continue;}
  if(['building','waterBody','region','settlement','parcel'].includes(kind)){shape={kind:'polygon',polygons:nwGeometryWorldPolygons(e,m)};if(!['building','waterBody'].includes(kind)&&!protectedIds.has(e.id))continue;}else if(['road','accessPath'].includes(kind)){shape={kind:'stroke',points:kind==='road'?nwRoadCentreline(e,entities):e.geometry.points,radius:e.payload.width/2};}else continue;addObstacle(shape,kind,protectedIds.has(e.id));
  if(kind==='building'&&nwResolveImagery(e,entities,m)){
   // Index the union for mixed cities, then test the source-specific circle.
   const bounds=nwScatterStampBounds(e,entities,m),p=e.geometry.transform;
   const radius=usesCurrent?Math.max(bounds.radius,usesLegacy?bounds.legacy:0):bounds.legacy;
   addObstacle({kind:'stroke',points:[{x:p.x,y:p.y}],radius},'building',protectedIds.has(e.id),{legacy:bounds.legacy,radius:bounds.radius});
  }
 }

 const round=x=>Math.round(x*1000)/1000||0;
 // A single regional job may admit the same grove several times.
 // Retain only numeric mask probes, scoped to the private draft.
 const key=nwTerrainDraftKey();
 let masks=nwGroveSurvey.active;
 if(key&&!masks){
  const drafts=nwEvaluateScatter.drafts??=new WeakMap();
  masks=drafts.get(key);
  if(!masks)drafts.set(key,masks=new Map());
 }
 let crownClear;
 for(const s of state.sources){
  const first=instances.length,retry=[];
  const grove=s.operations[0]?.key==='grove'&&s.operations[0].mode==='paint';
  const extent=s.algorithm===NW_SCATTER_CURRENT?'radius':'legacy';
  const variants=[...s.variants].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0),radii=variants.map(v=>v.appearance.kind==='builtin'?NW_SCATTER_RADII[v.appearance.key]:nwScatterStampBounds(entities.get(v.appearance.definitionId),entities,m)[extent]),maxRadius=Math.max(...variants.map((v,i)=>radii[i]*v.scale.max)),bounds={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity};for(const o of s.operations)if(o.mode==='paint'){const b=nwScatterShapeBounds(o.shape,m);for(const k of ['x0','y0'])bounds[k]=Math.min(bounds[k],b[k]);for(const k of ['x1','y1'])bounds[k]=Math.max(bounds[k],b[k]);}if(!Number.isFinite(bounds.x0))continue;
  const x0=Math.floor(bounds.x0/s.cellMetres),x1=Math.floor(bounds.x1/s.cellMetres),y0=Math.floor(bounds.y0/s.cellMetres),y1=Math.floor(bounds.y1/s.cellMetres),count=(x1-x0+1)*(y1-y0+1);if(count>131072)nwScatterFail('candidate cell allowance','RESOURCE_EXHAUSTED');const cache=new Map(),totalWeight=variants.reduce((n,v)=>n+v.weight,0),suppressed=new Set(s.suppressed),range=Math.ceil((2*maxRadius+s.minSpacingMetres)/s.cellMetres)+1;let sourceCount=0;
  // A mixed brush keeps its original variant weights. Capture all its
  // painted plant cells before obstacles and priority can hide them. This
  // includes cells that might otherwise sprout when a road moves later.
  const isPlant=v=>v.appearance.kind==='builtin'&&['oak','pine','shrub'].includes(v.appearance.key);
  const cells=plantCells&&variants.some(isPlant)&&variants.some(v=>!isPlant(v))?new Set():null;
  if(cells)plantCells.set(s.key,cells);
  // Large grove outlines are surveyed on each settlement admission.
  // Retain the exact point test and every work charge. Only edges close
  // enough to affect containment need a distance. The extra margin exceeds
  // projection roundoff within the 100 km coordinate envelope.
  const paint=s.operations.length===1&&s.operations[0].mode==='paint'?s.operations[0].shape:null;
  const poly=paint?.kind==='polygon'&&paint.polygons.length===1?paint.polygons[0]:null;
  const edges=poly&&!poly.holes.length&&(poly.outer.length>=32||key&&grove)?poly.outer.map((a,i,ring)=>{
   const b=ring[(i+1)%ring.length];
   return {a,b,left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),bottom:Math.min(a.y,b.y),top:Math.max(a.y,b.y)};
  }):null;
  function fitsPaint(p,r){
   const inside=nwGeometryPointLocation(p,paint.polygons,m)==='inside';
   const pad=r+1e-7,left=p.x-pad,right=p.x+pad,bottom=p.y-pad,top=p.y+pad;
   let fits=inside;
   for(const edge of edges){
    if(!fits||edge.right<left||edge.left>right||edge.top<bottom||edge.bottom>top)m.spend();
    else if(nwScatterDistance(p,edge.a,edge.b,m)<r)fits=false;
   }
   return fits;
  }
  // Only the paint mask is independent of the world. Recheck all obstacles,
  // terrain rims, suppression, spacing and priority in every evaluation.
  // A slot is a lookup hint. Test the actual point, radius and complete
  // outline, and never infer a match from a source key or revision alone.
  let survey;
  if(edges&&grove&&masks){
   const signature=JSON.stringify(paint);
   survey=masks.get(s.key);
   if(survey?.signature!==signature){
    survey={signature,slots:[]};
    masks.set(s.key,survey);
   }
  }
  function coveredCell(p,r,slot){
   if(!survey||slot<0)return fitsPaint(p,r);
   const old=survey.slots[slot],budget=m.snapshot();
   if(old&&old.x===p.x&&old.y===p.y&&old.r===r&&old.work<=budget.remaining){
    m.spend(old.work);
    return old.fits;
   }
   // Run the ordinary sequence near exhaustion to retain the exact failure.
   const fits=fitsPaint(p,r);
   survey.slots[slot]={x:p.x,y:p.y,r,fits,work:m.snapshot().spent-budget.spent};
   return fits;
  }
  function allowed(p,r,id=null,slot=-1){
   if(Math.abs(p.x)+r>NW_LIMITS.coordinate||Math.abs(p.y)+r>NW_LIMITS.coordinate)return false;
   let covered=false;for(const o of s.operations){m.spend();if(o.mode==='paint'&&(edges?coveredCell(p,r,slot):nwScatterShapeCircle(o.shape,p,r,true,m)))covered=true;else if(o.mode==='erase'&&nwScatterShapeCircle(o.shape,p,r,false,m))covered=false;}if(!covered||s.exclusions.custom.some(shape=>nwScatterShapeCircle(shape,p,r,false,m)))return false;
   if(id!==null){m.spend();cells.add(id);}
   const near=new Set(wide),pad=r+32;for(let x=Math.floor((p.x-pad)/CELL);x<=Math.floor((p.x+pad)/CELL);x++)for(let y=Math.floor((p.y-pad)/CELL);y<=Math.floor((p.y+pad)/CELL);y++){m.spend();for(const o of grid.get(x+':'+y)??[])near.add(o);}for(const o of near){m.spend();const extra=o.kind==='building'?s.exclusions.buildingClearanceMetres:o.kind==='road'?s.exclusions.roadClearanceMetres:o.kind==='accessPath'?s.exclusions.pathClearanceMetres:o.kind==='waterBody'?s.exclusions.waterClearanceMetres:s.exclusions.protectedAreas&&o.protected?0:null;if(extra!==null&&nwScatterShapeCircle(o.radii?{...o.shape,radius:o.radii[extent]}:o.shape,p,r+extra,false,m))return false;}
   return true;
  }
  function candidate(ix,iy){const k=ix+':'+iy;if(cache.has(k))return cache.get(k);if(++candidates>131072)nwScatterFail('combined candidate allowance','RESOURCE_EXHAUSTED');m.spend(12+7*s.key.length);let row=null;cache.set(k,null);if(ix<x0||ix>x1||iy<y0||iy>y1)return null;const random=i=>nwScatterStream(s.key,s.seed,ix,iy,NW_SCATTER_SALTS[i])/4294967296;if(random(0)>=s.density)return null;let weight=random(3)*totalWeight,index=0;for(;index<variants.length-1;index++){m.spend();if(weight<variants[index].weight)break;weight-=variants[index].weight;}const v=variants[index],scale=round(v.scale.min+(v.scale.max-v.scale.min)*random(4)),r=Math.ceil(radii[index]*scale*1000)/1000,p={x:round((ix+.2+.6*random(1))*s.cellMetres),y:round((iy+.2+.6*random(2))*s.cellMetres)};const id=s.key+':'+s.seed+':'+ix+':'+iy;
   if(!allowed(p,r,cells&&isPlant(v)?id:null,(ix-x0)*(y1-y0+1)+iy-y0))return null;
   // Review and Apply use the same turn. Do not change the stored
   // rotation range if the user later switches back to a freely rotating tree.
   const north=!opening&&v.appearance.kind==='builtin'&&v.appearance.key==='pine';
   const rotationDegrees=north?0:round(v.rotationDegrees.min+(v.rotationDegrees.max-v.rotationDegrees.min)*random(5));
   row={id,sourceKey:s.key,x:p.x,y:p.y,radius:r,scale,rotationDegrees,variantKey:v.key,appearance:v.appearance.kind==='builtin'?{kind:'builtin',key:v.appearance.key}:{kind:'stamp',definitionId:v.appearance.definitionId},priority:nwScatterStream(s.key,s.seed,ix,iy,NW_SCATTER_SALTS[6]),cellX:ix,cellY:iy};cache.set(k,row);return row;
  }
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const c=candidate(x,y);if(!c)continue;let keep=true;for(let dx=-range;dx<=range&&keep;dx++)for(let dy=-range;dy<=range;dy++){m.spend();if(dx===0&&dy===0)continue;const n=candidate(x+dx,y+dy);if(!n)continue;if(Math.hypot(c.x-n.x,c.y-n.y)<c.radius+n.radius+s.minSpacingMetres&&(n.priority<c.priority||n.priority===c.priority&&(n.cellX<c.cellX||n.cellX===c.cellX&&n.cellY<c.cellY))){keep=false;break;}}if(!keep||suppressed.has(c.id))continue;
   // Apply after priority resolution, so removing a tree at the rim
   // cannot promote a neighbour and shuffle otherwise unaffected trees.
   if(grove&&c.appearance.kind==='builtin'&&['oak','pine','shrub'].includes(c.appearance.key)){
    crownClear??=nwForestRims(project.world.entities,m);
    if(!crownClear(c,c.radius)){retry.push(c);continue;}
   }
   if(++sourceCount>4096)nwScatterFail('derived instance allowance (source)','RESOURCE_EXHAUSTED');if(instances.length>=8192)nwScatterFail('derived instance allowance (map)','RESOURCE_EXHAUSTED');instances.push(c);}
  // Reuse the original cell, seed, species, scale, and ID. Reserve all
  // accepted neighbours first. Each alternate must pass the same tests as
  // an original point, including custom exclusions, roads and water.
  if(retry.length){
   const spots=new Map();
   const occupy=t=>spots.set(t.cellX+':'+t.cellY,t);
   for(let i=first;i<instances.length;i++)occupy(instances[i]);
   function free(p,c){
    for(let dx=-range;dx<=range;dx++)for(let dy=-range;dy<=range;dy++){
     m.spend();
     const other=spots.get((c.cellX+dx)+':'+(c.cellY+dy));
     if(other&&Math.hypot(other.x-p.x,other.y-p.y)<c.radius+other.radius+s.minSpacingMetres)return false;
    }
    return true;
   }
   for(const c of retry){
    const jitter=k=>nwScatterStream(s.key,s.seed,c.cellX,c.cellY,k)/4294967296;
    const options=[];
    for(let i=0;i<9;i++){
     m.spend(12+2*s.key.length);
     const x=round((c.cellX+.08+.37*(i%3)+.1*jitter(173+i))*s.cellMetres);
     const y=round((c.cellY+.08+.37*Math.floor(i/3)+.1*jitter(457+i))*s.cellMetres);
     options.push({x,y,d:(x-c.x)**2+(y-c.y)**2});
    }
    for(const p of options.sort((a,b)=>a.d-b.d)){
     if(!crownClear(p,c.radius)||!free(p,c)||!allowed(p,c.radius))continue;
     if(++sourceCount>4096)nwScatterFail('derived instance allowance (source)','RESOURCE_EXHAUSTED');if(instances.length>=8192)nwScatterFail('derived instance allowance (map)','RESOURCE_EXHAUSTED');
     const placed={...c,x:p.x,y:p.y};
     occupy(placed);instances.push(placed);
     break;
    }
   }
  }
 }
 return {instances,summary:{...summary,candidates,instances:instances.length},work:m.snapshot()};
}
