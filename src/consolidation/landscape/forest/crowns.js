// forest · crowns
import {
  nwBridgeDecks, nwCreateStructureMeter, nwGeometryWorldPolygons, nwRoadCentreline,
} from "mappo:native";

export const r20CrownWeights=new WeakMap();

export function r20CrownSurvey(woods,project){
 if(!woods||!project)return;
 let weights=r20CrownWeights.get(project);
 if(!weights)r20CrownWeights.set(project,weights=new WeakMap());
 if(woods.weights===weights)return;
 // Index crowns, not edges. A large map with one forest only needs
 // buckets around that forest, even if the rest is densely developed.
 const cells=new Map(),cell=x=>Math.floor(x/24);
 let maxRadius=0,x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const plot of woods.plots.values()){
  plot.weights=weights;
  for(const t of plot.trees){
   if(weights.has(t))continue;
   const x=cell(t.x),y=cell(t.y),k=x+','+y;
   let bucket=cells.get(k);
   if(!bucket)cells.set(k,bucket={x,y,trees:[]});
   bucket.trees.push(t);
   maxRadius=Math.max(maxRadius,t.radius);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   weights.set(t,0);
  }
 }
 woods.weights=weights;
 if(!cells.size)return;
 function segment(a,b,r,width,strength,outer=width){
  const pad=maxRadius+outer+r;
  const l=Math.max(x0,cell(Math.min(a.x,b.x)-pad)),h=Math.min(x1,cell(Math.max(a.x,b.x)+pad));
  const u=Math.max(y0,cell(Math.min(a.y,b.y)-pad)),v=Math.min(y1,cell(Math.max(a.y,b.y)+pad));
  if(l>h||u>v)return;
  const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
  function thin(rows){
   for(const t of rows){
    const x=t.x-a.x,y=t.y-a.y,k=d?Math.max(0,Math.min(1,(x*dx+y*dy)/d)):0;
    const gap=Math.sqrt((x-k*dx)**2+(y-k*dy)**2)-t.radius-r;
    if(gap>=outer)continue;
    const q=1-Math.max(0,Math.min(1,gap/width));
    // Rural groves often sit several metres beyond a clear shoulder.
    // Leave the strongest thinning at the verge itself. A much weaker
    // second falloff across the open strip meets more distant trees.
    let fade=q*q*(3-2*q);
    if(outer>width){
     const f=1-Math.max(0,gap-width)/(outer-width);
     fade=.8*fade+.2*f*f*(3-2*f);
    }
    // Take the strongest influence at each tree. Splitting a road or a
    // ledge never multiplies the fade. Stable variation breaks up rows.
    const variety=.84+.28*((t.priority>>>0)/4294967296);
    const weight=fade*strength*variety*(t.appearance.key==='shrub'?.48:1);
    if(weight>weights.get(t))weights.set(t,weight);
   }
  }
  if((h-l+1)*(v-u+1)>cells.size*2){
   for(const box of cells.values())if(box.x>=l&&box.x<=h&&box.y>=u&&box.y<=v)thin(box.trees);
  }else for(let i=l;i<=h;i++)for(let j=u;j<=v;j++){
   const box=cells.get(i+','+j);if(box)thin(box.trees);
  }
 }
 const entities=new Map(project.world.entities.map(e=>[e.id,e])),forks=new Map(),m=nwCreateStructureMeter();
 const trail=(points,r,width,strength,outer=width)=>{
  for(let i=1;i<points.length;i++)segment(points[i-1],points[i],r,width,strength,outer);
 };
 for(const e of entities.values()){
  if(e.kind==='road'){
   const {width,startId,endId}=e.payload;
   trail(nwRoadCentreline(e,entities),width/2,12,.71,26);
   for(const id of [startId,endId]){
    let f=forks.get(id);if(!f)forks.set(id,f={n:0,width:0});
    f.n++;f.width=Math.max(f.width,width);
   }
  }else if(e.kind==='accessPath')trail(e.geometry.points,e.payload.width/2,7,.59);
  else if(e.kind==='bridgeSpan'){
   for(const deck of nwBridgeDecks(e,entities,m))trail(deck.points,deck.width/2,12,.71,26);
  }else if(e.kind==='terrainBand'||e.kind==='waterBody'||e.kind==='building'){
   const cliff=e.kind==='terrainBand',bank=e.kind==='waterBody';
   const width=cliff?13:bank?9:10,strength=cliff?.68:bank?.55:.64;
   for(const poly of nwGeometryWorldPolygons(e,m))for(const ring of [poly.outer,...poly.holes]){
    trail(ring,0,width,strength,cliff?22:width);
    segment(ring.at(-1),ring[0],0,width,strength,cliff?22:width);
   }
  }
 }
 for(const [id,f] of forks)if(f.n>=3){
  const p=entities.get(id).geometry.position;
  segment(p,p,f.width/2,19,.83,26);
 }
}

export function r20CrownRadius(t,project,amount){
 if(!amount||!t.sourceKey)return t.radius;
 const taper=r20CrownWeights.get(project)?.get(t);
 return taper?t.radius*(1-taper*amount/100):t.radius;
}
