// habitat · field
import {
  livingBanks,
} from "../shore/survey.js";
import {
  nwGroundHash, nwGroundNoise, nwPaletteRenderBounds,
} from "mappo:native";
import {
  r17Contains,
} from "../roads/survey.js";

export const r20Plans=new WeakMap();

export function r20Field(plan,land,woods){
 const prev=r20Plans.get(plan);
 if(prev&&prev.land===land&&prev.woods===woods)return prev;
 const bins=new Map(),wide=[],tiles=new Map(),node=new Map(),cell=n=>Math.floor(n/32);
 function add(item,pad=14){
  const x0=cell(item.x0-pad),x1=cell(item.x1+pad),y0=cell(item.y0-pad),y1=cell(item.y1+pad);
  if((x1-x0+1)*(y1-y0+1)>100){wide.push(item);return}
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
   const key=i+','+j;
   let entries=bins.get(key);
   if(!entries)bins.set(key,entries=[]);
   entries.push(item);
  }
 }
 function line(k,a,b,r=0,meta=null){
  const dx=b.x-a.x,dy=b.y-a.y;
  add({k,meta,x0:Math.min(a.x,b.x)-r,x1:Math.max(a.x,b.x)+r,
   y0:Math.min(a.y,b.y)-r,y1:Math.max(a.y,b.y)+r,
   x:a.x,y:a.y,dx,dy,inv:1/(dx*dx+dy*dy||1),r});
 }
 // Keep parcel and building interiors free of wild growth. This includes
 // custom finishes, courtyards and holes. Public greens can grow freely.
 for(const area of plan.areas){
  const k=area.kind,band=k==='terrainBand',water=k==='waterBody';
  if(!band&&!water&&k!=='parcel'&&k!=='building')continue;
  const lot=land?.lots.get(area.id);
  if(lot?.type==='green'&&!lot.custom&&!lot.homes.length)continue;
  if(water){
   for(const shore of livingBanks(area)){
    if(shore.kind==='ocean')continue;
    for(const e of shore.segs){
     const wet=shore.wetland||shore.kind==='lake'&&[.12,.5,.88].some(t=>{
      const d=e.s+e.length*t;
      return shore.conditions(d,shore.sample(d)).habitat==='wetland';
     });
     line('water',e.p,e.q,0,{kind:shore.kind,wetland:wet,side:shore.side});
    }
   }
   continue;
  }
  for(const p of area.polygons){
   if(!band)add({k:'mask',p,...nwPaletteRenderBounds(p.outer)},0);
   for(const ring of [p.outer,...p.holes]){
    let a=ring.at(-1),twice=0;
    if(band)for(const b of ring){twice+=a.x*b.y-b.x*a.y;a=b}
    const meta=band?{area,side:(ring===p.outer?1:-1)*Math.sign(twice)}:lot?.type??'cottage';
    for(const b of ring){line(band?'rim':'yard',a,b,0,meta);a=b}
   }
  }
 }
 for(const road of plan.roads){
  const pts=road.points,r=(road.width??3)/2;
  for(let i=1;i<pts.length;i++)line('road',pts[i-1],pts[i],r);
  if(!pts.length||road.footpath)continue;
  for(const p of [pts[0],pts.at(-1)]){
   const key=p.x+','+p.y;
   let record=node.get(key);
   if(!record)node.set(key,record={n:0,r,p});
   record.n++;record.r=Math.max(record.r,r);
  }
 }
 for(const {n,p,r} of node.values())if(n>=3)line('fork',p,p,r);
 for(const path of plan.paths){
  const pts=path.points;
  for(let i=1;i<pts.length;i++)line('path',pts[i-1],pts[i],(path.width??1)/2);
 }
 if(woods)for(const plot of woods.plots.values())for(const tree of plot.trees){
  if(tree.appearance.key!=='shrub')line('tree',tree,tree,tree.radius);
 }
 // A single query returns the nearest of each type in metres. A field
 // position can be damp, shaded, and near a gate at the same time.
 function distances(items,x,y){
  let yard=15,rock=15,water=15,road=15,path=15,fork=15,tree=15;
  let rim=null,shore=null,type=null,foot=false,dx=0,dy=0;
  for(const s of items){
   if(s.k==='mask'){
    if(x>=s.x0&&x<=s.x1&&y>=s.y0&&y<=s.y1&&r17Contains({x,y},s.p.outer)&&!s.p.holes.some(h=>r17Contains({x,y},h)))return;
    continue;
   }
   if(x<s.x0-14||x>s.x1+14||y<s.y0-14||y>s.y1+14)continue;
   const u=x-s.x,v=y-s.y,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dy)*s.inv));
   const a=u-t*s.dx,b=v-t*s.dy,d=Math.sqrt(a*a+b*b)-s.r;
   switch(s.k){
    case 'road':if(d<-.3)return;road=Math.min(road,d);break;
    case 'path':if(d<0)return;path=Math.min(path,d);break;
    case 'yard':if(d<yard){type=s.meta;yard=d}break;
    case 'fork':fork=Math.min(fork,d);break;
    case 'tree':if(d<-.25)return;tree=Math.min(tree,d);break;
    case 'rim':if(d<rock){rock=d;rim=s.meta.area;foot=s.meta.side*(a*s.dy-b*s.dx)>=0;dx=a;dy=b}break;
    case 'water':if(d<water){
      water=d;shore=s.meta.side*(a*s.dy-b*s.dx)>=0?s.meta:null;
     }break;
   }
  }
  if(water<14&&!shore)return;
  if(Math.min(rock,water,yard,road,fork)>=14)return;
  return {x,y,rock,rim,foot,dx,dy,water,shore,tree,fork,path,road,yard,type};
 }
 // A new foreground tile may replace only samples outside the visible
 // range, incompatible samples or ones already read during this pass.
 // The limit includes every reserved entry. A full reservation makes
 // early misses temporary until the first reusable slot is consumed.
 const limit=288;
 function begin(x0,y0,x1,y1,fine,background){
  const work={};
  if(!background&&tiles.size&&tiles.size+(x1-x0+1)*(y1-y0+1)>limit){
   work.available=new Set();
   for(const [key,t] of tiles){
    if(t.i<x0||t.i>x1||t.j<y0||t.j>y1||(fine&&!t.fine))work.available.add(key);
   }
  }
  return work;
 }
 function tile(i,j,fine,background=false,work={}){
  work.transient=false;
  const available=work.available;
  const key=i+','+j;
  const entry=tiles.get(key);
  if(entry&&(!fine||entry.fine)){
   if(!background){
    tiles.delete(key);tiles.set(key,entry);
    available?.add(key);
   }
   return entry.rows;
  }
  let items=bins.get(key);
  if(wide.length){
   const other=wide.filter(s=>s.x1+14>=32*i&&s.y1+14>=32*j&&s.x0-14<32*i+32&&s.y0-14<32*j+32);
   if(other.length)items=other.concat(items??[]);
  }
  if(!items||!items.some(s=>s.k!=='tree'&&s.k!=='mask'&&s.k!=='path'))return null;
  const rows=[],stride=fine?1:2;
  for(let u=16*i;u<16*i+16;u+=stride)for(let v=16*j;v<16*j+16;v+=stride){
   const major=!((u|v)&1),seed=Math.imul(u,314927)^Math.imul(v,803551);
   const x=2*u+.12+1.76*nwGroundHash(311,u,v),y=2*v+.12+1.76*nwGroundHash(317,u,v);
   const q=distances(items,x,y);
   if(!q)continue;
   q.seed=seed;q.major=major;
   q.p=.59*nwGroundNoise(407,x/7,y/7,256)+.41*nwGroundNoise(131,x/2.9,y/2.9,256);
   q.h=nwGroundHash(101,u,v);q.mix=nwGroundHash(253,u,v);
   q.angle=nwGroundHash(391,u,v)*6.283;
   rows.push(q);
  }
  // Overview tiles may populate spare slots. They must never displace a
  // foreground tile, even when the overview needs a finer sample grid.
  if((background&&(entry||tiles.size>=limit))||
     (!entry&&tiles.size>=limit&&available?.size===0)){
   work.transient=true;
   return rows;
  }
  if(entry||tiles.size>=limit){
   const victim=entry?key:(available??tiles).keys().next().value;
   const prior=tiles.get(victim).rows;
   // Once detached, an evicted surface cannot be read by another tile or frame.
   const ink=value.ink?.get(prior);
   if(ink?.tile)work.spare=ink.tile;
   value.ink?.delete(prior);
   tiles.delete(victim);
   available?.delete(victim);
  }
  tiles.set(key,{i,j,fine,rows});
  available?.add(key);
  return rows;
 }
 const value={land,woods,bins,wide,begin,tile,tiles};
 r20Plans.set(plan,value);
 return value;
}
