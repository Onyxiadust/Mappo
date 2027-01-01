// RT-01. Only survey admitted projects. These detached estimates never admit edits.
import {nwPrepareTerrainBands,nwGeometryWorldPolygons,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwRoadCentreline,nwSegmentRelation} from './engine/world-geometry.js';
import {nwBridgeDecks} from './engine/world-water.js';
import {NW_LIMITS,nwCreateStructureMeter} from './engine/world-structure.js';
import {NwDiagnosticError} from './engine/world-diagnostic.js';

export function nwSurveyTerrain(project,{x,y,size=12,cols=24,rows=16,target=0},m=nwCreateStructureMeter(),ground=null,blocked=null){
 const n=cols*rows;
 if(![x,y,size,cols,rows,target].every(Number.isSafeInteger)||size<1||cols<1||rows<1||n>768||target<0||
    Math.max(-x,-y,x+cols*size,y+rows*size)>NW_LIMITS.coordinate)
  throw new NwDiagnosticError('INVALID_INPUT','Choose up to 768 whole sites inside the world',{},'editor');
 return nwScanTerrain(project,{x,y,size,cols,rows,target},m,ground,blocked,false);
}

// Full draft previews use the same geometry predicates as editor windows.
// The preview chooses its own grid and never enlarges the public window API.
export function nwSurveyExtent(project,width,height,size,m,reserves=false){
 if(![width,height,size].every(Number.isSafeInteger)||size<1||Math.min(width,height)<size||Math.max(width,height)>NW_LIMITS.coordinate)
  throw new NwDiagnosticError('INVALID_INPUT','Invalid survey extent',{},'editor');
 const cols=Math.floor(width/size),rows=Math.floor(height/size);
 m.spend(cols*rows);
 return nwScanTerrain(project,{x:-cols*size/2,y:-rows*size/2,size,cols,rows,target:0},m,null,reserves?new Set(project.world.entities.filter(e=>e.kind==='settlement').map(e=>e.id)):null,true);
}

function nwScanTerrain(project,{x,y,size,cols,rows,target},m,ground,blocked,draft){
 const n=cols*rows;
 const entities=new Map(),bands=[];
 for(const e of project.world.entities){m.spend();entities.set(e.id,e);if(e.kind==='terrainBand')bands.push(e);}
 const terrain=ground?.terrain??nwPrepareTerrainBands(bands,m,{scanRows:true});
 const cells=Array.from({length:n},(_,i)=>({x:x+i%cols*size,y:y+Math.floor(i/cols)*size}));
 // Rasterize into bounded buckets immediately. Include both sides of grid lines.
 function index(points,r,visit){
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  for(const p of points){
   m.spend();left=Math.min(left,p.x);right=Math.max(right,p.x);bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);
  }
  const first=Math.max(0,Math.ceil((left-r-x-1e-8)/size)-1),last=Math.min(cols-1,Math.floor((right+r-x+1e-8)/size));
  const low=Math.max(0,Math.ceil((bottom-r-y-1e-8)/size)-1),high=Math.min(rows-1,Math.floor((top+r-y+1e-8)/size));
  for(let j=low;j<=high;j++)for(let i=first;i<=last;i++){m.spend();visit(cells[j*cols+i]);}
 }
 const boxes=new Map();
 function box(c){
  if(!boxes.has(c)){
   const {x,y}=c;
   boxes.set(c,[{outer:[{x,y},{x:x+size,y},{x:x+size,y:y+size},{x,y:y+size}],holes:[]}]);
  }
  return boxes.get(c);
 }
 const contains=(c,p)=>p.x>=c.x&&p.x<=c.x+size&&p.y>=c.y&&p.y<=c.y+size;
 for(const band of terrain.bands){
  const ring=band.geometry.polygons[0].outer;
  index(ring,0,c=>{c.inBounds=true;});
  ring.forEach((a,i)=>{
   const b=ring[(i+1)%ring.length];
   index([a,b],0,c=>{
    if(c.rim)return;
    const corners=box(c)[0].outer;
    c.rim=contains(c,a)||contains(c,b)||corners.some((p,k)=>nwSegmentRelation(a,b,p,corners[(k+1)%4],m)!=='disjoint');
   });
  });
 }
 function corridor(points,width,road=false,eligible=false){
  const key=road?'road':'occupied';
  index(points,width/2,c=>{if((!c[key]||eligible&&!c.frontage)&&nwGeometryPathHitsPolygons(points,width/2,box(c),m)){
   c[key]=true;if(eligible)c.frontage=true;
  }});
 }
 for(const e of entities.values()){
  m.spend();
  // In expansion mode every region is reserved by default. Masks also
  // stop the access flood from starting inside a protected holding.
  if(blocked&&(e.kind==='region'||blocked.has(e.id)&&['terrainBand','settlement'].includes(e.kind))){
   for(const p of e.geometry.polygons)index(p.outer,0,c=>{
    if(!c.reserved&&nwGeometryPolygonsContact([p],box(c),m))c.reserved=c.occupied=true;
   });
  }
  switch(e.kind){
   case 'terrainBand':case 'region':case 'settlement':case 'assetDefinition':case 'imageResource':break;
   case 'junction':index([e.geometry.position],0,c=>{if(contains(c,e.geometry.position))c.occupied=true;});break;
   case 'building':case 'parcel':case 'waterBody':{
    const polygons=nwGeometryWorldPolygons(e,m),key=e.kind==='waterBody'?'water':'occupied';
    for(const p of polygons)index(p.outer,0,c=>{if(!c[key]&&nwGeometryPolygonsContact([p],box(c),m)){
     c[key]=true;
     if(draft&&key==='water')c.waterKind=e.payload.waterKind;
    }});
    break;
   }
   case 'road':corridor(nwRoadCentreline(e,entities),e.payload.width,true,blocked&&e.payload.class==='ordinary'&&e.payload.rights==='public'&&!blocked.has(e.id));break;
   case 'accessPath':corridor(e.geometry.points,e.payload.width);break;
   case 'bridgeSpan':for(const d of nwBridgeDecks(e,entities,m))corridor(d.points,d.width);break;
   default:throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Unknown survey obstacle',{},'editor');
  }
 }
 const counts={rim:0,water:0,occupied:0,clear:0};
 for(const c of cells){
  m.spend();
  if(!c.rim){
   const s=c.inBounds?terrain.surface({x:c.x+size/2,y:c.y+size/2},m):{heightMm:0,bandId:null};
   c.heightMm=s.heightMm;c.bandId=s.bandId;
  }
  delete c.inBounds;
  c.kind=c.rim?'rim':c.water?'water':c.occupied||c.road?'occupied':'clear';
  counts[c.kind]++;
 }
 const step=(i,d)=>d===0?(i%cols?i-1:-1):d===1?(i%cols<cols-1?i+1:-1):d===2?i-cols:i+cols;
 // Multi-source distances in whole grid steps. Road reach crosses only clear land.
 function distances(key,seed,land){
  const queue=[];
  cells.forEach((c,i)=>{m.spend();if(seed(c)){queue.push(i);c[key]=0;}else c[key]=null;});
  for(let k=0;k<queue.length;k++){
   const i=queue[k],a=cells[i];
   for(let d=0;d<4;d++){
    m.spend();const b=cells[step(i,d)];
    if(!b||b[key]!==null||land&&(b.kind!=='clear'||a.bandId!==b.bandId))continue;
    b[key]=a[key]+1;queue.push(step(i,d));
   }
  }
 }
 distances('rimSteps',c=>c.rim,false);
 distances('waterSteps',c=>c.water,false);
 distances('roadSteps',c=>(blocked?c.frontage&&!c.reserved:c.road)&&!c.rim&&!c.water,true);
 const patches=[],ramps=[];
 let served=0,passes=0;
 cells.forEach((start,i)=>{
  if(start.kind!=='clear'||start.patch!==undefined)return;
  const queue=[i],id=patches.length;start.patch=id;
  for(let k=0;k<queue.length;k++){
   const j=queue[k],c=cells[j],around=[];
   for(let d=0;d<4;d++){
    m.spend();const h=step(j,d),b=cells[h];around.push(b);
    if(b?.kind==='clear'&&b.bandId===c.bandId&&b.patch===undefined){b.patch=id;queue.push(h);}
    // A straight run over one or two rim squares. Only screen grade and adjacency.
    if(d%2&&b?.rim&&!b.water&&!b.occupied&&!b.road){
     let z=step(h,d),end=cells[z];
     if(end?.rim&&!end.water&&!end.occupied&&!end.road){z=step(z,d);end=cells[z];}
     if(end?.kind!=='clear'||end.bandId===c.bandId)continue;
     const child=[c,end].find(p=>p.bandId&&entities.get(p.bandId).payload.parentId===(p===c?end:c).bandId);
     if(!child)continue;
     const run=Math.hypot(c.x-end.x,c.y-end.y),grade=Math.abs(c.heightMm-end.heightMm)/(1000*run);
     if(grade<=.5)ramps.push(Object.freeze({from:j,to:z,run,grade,mode:grade<=.25?'road':'foot'}));
    }
   }
   const open=p=>p?.kind==='clear',wall=p=>p?.rim||p?.water;
   c.pass=!!((open(around[0])&&open(around[1])&&wall(around[2])&&wall(around[3]))||
    (open(around[2])&&open(around[3])&&wall(around[0])&&wall(around[1])));
   if(c.pass)passes++;
   c.commercial=c.roadSteps!==null&&c.roadSteps<=2;
   c.defensive=c.heightMm>0&&c.rimSteps===1;
   c.constrained=c.pass||c.rimSteps===1||c.waterSteps===1;
  }
  const isolated=start.roadSteps===null;
  if(!isolated)served+=queue.length;
  patches.push(Object.freeze({id,bandId:start.bandId,heightMm:start.heightMm,sites:queue.length,isolated}));
 });
 const clearArea=counts.clear*size*size,shortfall=Math.max(0,target-counts.clear);
 return Object.freeze({x,y,size,cols,rows,counts:Object.freeze(counts),clearArea,served,passes,target,shortfall,
  pressure:counts.clear?target/counts.clear:null,patches:Object.freeze(patches),ramps:Object.freeze(ramps),
  cells:Object.freeze(cells.map(Object.freeze))});
}
