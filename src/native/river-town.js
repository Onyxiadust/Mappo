import {nwPlanCapacity} from './planning-ground.js';
import {nwMountainBands,NW_MOUNTAIN_DEFAULTS} from './mountains.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwGeometryWorldPolygons,nwRoadCentreline} from './engine/world-geometry.js';
import {nwConstructRiverBanks} from './engine/world-water.js';
import {nwPlanAddresses} from './engine/world-structure.js';

export const nwRiverDefaults=()=>({form:'valley',axis:'auto',width:14,levels:4,rise:12,seed:42});

export const nwForgeDefaults=()=>({...nwRiverDefaults(),spanX:1080,spanY:1080});

// A river reserves a corridor in the street graph before any sites are
// allocated. The two banks share one network, ID space and access graph.
export function nwRiverTownPlan(q){
 const fixed=Object.hasOwn(q,'spanX');
 const axisForLand=q.axis==='auto'?(q.seed%2?'x':'y'):q.axis;
 let axis=axisForLand,along=axis==='x'?'y':'x',center=0;
 const extent=k=>(k==='x'?q.spanX:q.spanY)/2;
 const inside=p=>Math.abs(p.x)<=extent('x')&&Math.abs(p.y)<=extent('y');
 const failSize=()=>{throw Error('Town exceeds the fixed valley. Increase the valley width or height, or request fewer buildings. Geography was preserved.');};
 let routed=[],crossings=0;
 function checkBounds(){if(fixed&&!routed.every(inside))failSize();}
 const half=q.width/2,margin=half+24;
 function route({nodes,edges},boundary,m){
  const points=[...nodes,...edges.flatMap(e=>e.interior)];
  const candidates=[];
  for(const k of ['x','y']){
   if(fixed&&k!==axis)continue;
   const xs=points.map(v=>v[k]).sort((a,b)=>{m.spend();return a-b;});
   const lo=xs[0],hi=xs.at(-1),span=hi-lo;
   if(span<1)continue;
   const ideal=lo+span*(.38+((Math.imul(q.seed,2654435761)>>>0)%25)/100);
   for(let i=1;i<xs.length;i++){
    m.spend();
    const gap=xs[i]-xs[i-1],c=xs[i]-gap/2;
    if(!gap)continue;
    candidates.push({k,c,score:Math.min(gap,2*margin)-Math.abs(c-ideal)*.65+(q.axis===k?100000:0)});
   }
  }
  if(!candidates.length)throw Error('No street crosses the fixed river. Try another river direction.');
  const best=candidates.reduce((a,b)=>a.score>=b.score?a:b);
  if(!fixed){axis=best.k;along=axis==='x'?'y':'x';center=best.c;}
  // A monotone stretch opens both banks while preserving the graph.
  const space=Math.min(...points.map(v=>Math.abs(v[axis]-best.c)));
  const shift=Math.max(0,margin-space);
  routed=[...new Set([...points,...(boundary??[])])];
  for(const v of routed){
   m.spend();v[axis]=(v[axis]+(v[axis]<best.c?-shift:shift)-(fixed?best.c:0))||0;
  }
  checkBounds();
  if(fixed)crossings=edges.filter(e=>{
   const line=[e.a,...e.interior,e.b];
   return line.some((p,i)=>i&&p[axis]*line[i-1][axis]<0);
  }).length;
 }
 function geography([l,r],[bottom,top]){
  const rows=[],mm=x=>Math.round(x*1000)/1000||0;
  const point=(u,v)=>({[axis]:mm(u),[along]:mm(v)});
  const area=outer=>({kind:'area',z:0,polygons:[{outer,holes:[]}]});
  function add(kind,geometry,payload,parent=null){
   return rows.push({kind,geometry,payload,parent})-1;
  }
  const band=(name,outer,parent)=>add('terrainBand',area(outer),{name,deltaMm:q.rise*1000},parent);
  const water=(name,waterKind,geometry)=>add('waterBody',geometry,{name,waterKind});
  let state=q.seed;
  const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  // Keep water draws independent of ridge construction in fixed worlds.
  let ridgeState=(q.seed^0x9e3779b9)>>>0;
  const ridgeSeed=()=>fixed?(ridgeState=(Math.imul(ridgeState,1664525)+1013904223)>>>0):Math.floor(draw()*4294967296);
  const spring=top+164;
  const rim=Array.from({length:28},(_,i)=>{
   const t=(axis==='x'?1:-1)*2*Math.PI*(i+.5)/28,a=.88+.12*draw();
   return [a*Math.cos(t),a*Math.sin(t)];
  });
  const oval=(v,x,y)=>rim.map(([u,w])=>point(center+u*x,v+w*y));
  let parent=null;
  for(let j=0;j<q.levels;j++){
   const f=1-j*.55/(q.levels-1);
   parent=band('Spring terrace '+(j+1),oval(spring,111*f,112*f),parent);
  }
  water('Headwater lake','lake',area(oval(spring,33,29)));
  // The stream flows down the terraces, through the reserved corridor
  // and out to the low lake or coast. The banks never approach a lot.
  const path=[point(center,spring),point(center,top+35)];
  const steps=Math.max(2,Math.min(16,Math.floor((top-bottom)/60)));
  for(let i=1;i<steps;i++)path.push(point(center+(draw()-.5)*8,top+35-i*(top-bottom+70)/steps));
  path.push(point(center,bottom-35),point(center,bottom-135));
  water('Town river','river',nwConstructRiverBanks(path,q.width));
  if(q.form==='coast'){
   const coast=Array.from({length:23},(_,i)=>point(l-165+(r-l+330)*i/22,bottom-78-25*draw()));
   coast.push(point(r+165,bottom-245),point(l-165,bottom-245));
   water('Outer bay','ocean',area(axis==='x'?coast.reverse():coast));
  }else water('Lower lake','lake',area(oval(bottom-140,98,87)));
  for(const side of [-1,1]){
   if(q.form==='coast'&&side===1)continue;
   const bands=nwMountainBands({...NW_MOUNTAIN_DEFAULTS,seed:ridgeSeed(),form:q.form==='alpine'?'range':'ridge',
    levels:q.levels,rise:q.rise,bearing:0,roughness:74});
   const base=rows.length,outer=bands[0].outer,ys=outer.map(p=>p.y),xs=outer.map(p=>p.x);
   const y0=Math.min(...ys),y1=Math.max(...ys),x0=Math.min(...xs),x1=Math.max(...xs);
   const width=q.form==='alpine'?180:108;
   const start=side===1?Math.max(r+40,center+130):Math.min(l-40,center-130)-width;
   for(const b of bands){
    const ring=b.outer.map(p=>point(start+width*(p.y-y0)/(y1-y0),bottom-18+(top-bottom+88)*(p.x-x0)/(x1-x0)));
    band((axis==='x'?(side===1?'East ':'West '):(side===1?'North ':'South '))+b.name,axis==='x'?ring.reverse():ring,b.parent===null?null:base+b.parent);
   }
  }
  return rows;
 }
 // Materialize the land before the street planner requests any space.
 const reserved=fixed?geography([-extent(axis),extent(axis)],[-extent(along),extent(along)]):null;
 function finish(project){
  const world=project.world,es=new Map(world.entities.map(e=>[e.id,e]));
  const roads=world.entities.filter(e=>e.kind==='road').map(e=>({e,ps:nwRoadCentreline(e,es)}));
  const pts=roads.flatMap(r=>r.ps);
  const range=k=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))];

  const rows=reserved?reserved.slice():geography(range(axis),range(along));
  if(fixed){
   const meter=nwCreateStructureMeter();
   for(const e of world.entities){
    const g=e.geometry;
    if((g.kind==='area'||g.kind==='localArea')&&nwGeometryWorldPolygons(e,meter).some(p=>!p.outer.every(inside)))failSize();
    if(g.points&&!g.points.every(inside))failSize();
   }
  }
  let bridges=0;
  for(const {e,ps} of roads){
   let at=0,from=null,to;
   for(let i=1;i<ps.length;i++){
    const a=ps[i-1],b=ps[i],len=Math.hypot(b.x-a.x,b.y-a.y),d=b[axis]-a[axis];
    if((a[axis]-center)*(b[axis]-center)<0){
     const station=at+len*(center-a[axis])/d,reach=(half+7+e.payload.width/2)*len/Math.abs(d);
     from??=station-reach;to=station+reach;
    }
    at+=len;
   }
   if(from===null)continue;
   rows.push({kind:'bridgeSpan',geometry:{kind:'carrierIntervals',intervals:[{carrierId:e.id,fromDistance:from,toDistance:to}]},
    payload:{name:'River crossing '+(++bridges),deckWidth:e.payload.width}});
  }
  if(!bridges)throw Error('No connected crossing. Try the other river direction.');
  if(fixed)nwPlanCapacity(world,rows.length,0,'Geography and crossings');
  const reservation=nwPlanAddresses(world.allocation,world.allocation.namespaces[0].namespace,rows.map((_,i)=>'land:'+i));
  const ids=new Map(reservation.addresses.map(a=>[a.key,a.id]));
  world.allocation=reservation.allocation;
  for(const [i,{kind,geometry,payload,parent}] of rows.entries()){
   const data=kind==='terrainBand'?{...payload,parentId:parent===null?null:ids.get('land:'+parent)}:payload;
   world.entities.push({id:ids.get('land:'+i),kind,origin:'generated',geometry,payload:data});
  }
  return bridges;
 }
 return {get reservedEntities(){return reserved?reserved.length+crossings:0;},
  route,expand(){if(fixed)checkBounds();else center*=1.5;},dry:s=>(!fixed||inside(s))&&Math.abs(s[axis]-center)>margin,finish};
}
