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

export function r20Field(plan,land,woods,previous=null,timer=null){
 const prev=r20Plans.get(plan);
 if(prev&&prev.land===land&&prev.woods===woods)return prev;
 let fringe=0;
 const partial=new Map();
 const bins=new Map(),wide=[],tiles=new Map(),node=new Map(),cell=n=>Math.floor(n/32);
 function add(item,pad=14){
  const x0=cell(item.x0-pad),x1=cell(item.x1+pad),y0=cell(item.y0-pad),y1=cell(item.y1+pad);
  if((x1-x0+1)*(y1-y0+1)>100){wide.push(item);return}
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
   // The distance query starts at 15 m. Exclude diagonal rim segments
   // only when the entire tile is farther than that from the infinite
   // line. Keep equality, degeneracies, endpoints and all tie ordering.
   if(item.k==='rim'){
    const {x,y,dx,dy}=item;
    const cross=Math.abs((32*i+16-x)*dy-(32*j+16-y)*dx);
    if(cross>16*(Math.abs(dx)+Math.abs(dy))+15.000001*Math.hypot(dx,dy)){
     fringe++;continue;
    }
   }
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
 // range or incompatible samples. Never evict visible survivors.
 // The limit includes every reserved entry. A full reservation makes
 // early misses temporary until the first reusable slot is consumed.
 let limit=288,recent=0,older=0;
 function begin(x0,y0,x1,y1,fine,background){
  const work={columns:0,hits:0,rowReuse:0,samples:0,retained:0,sparse:0};
  if(!background){
   // Retain neighbours for two foreground passes on a zoom reversal.
   // The existing ceiling includes all levels and background work.
   const demand=Math.min(288,Math.max(72,2*(x1-x0+3)*(y1-y0+3)));
   limit=Math.max(demand,recent,older);older=recent;recent=demand;
   if(tiles.size>limit)for(const [key,t] of tiles){
    if(tiles.size<=limit)break;
    if(t.i<x0||t.i>x1||t.j<y0||t.j>y1){
     value.ink?.delete(t.rows);tiles.delete(key);
    }
   }
  }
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
    // Reserve valid foreground samples through the entire pass.
    // Repeated wide reviews must not flush the left edge at the right.
   }
   work.retained++;
   return entry.rows;
  }
  let items=bins.get(key);
  if(wide.length){
   const other=wide.filter(s=>s.x1+14>=32*i&&s.y1+14>=32*j&&s.x0-14<32*i+32&&s.y0-14<32*j+32);
   if(other.length)items=other.concat(items??[]);
  }
  if(!items||!items.some(s=>s.k!=='tree'&&s.k!=='mask'&&s.k!=='path'))return null;
  work.samples++;
  const rows=[],stride=fine?1:2;
  // Narrow dense tiles once per sample column. The 1.88 m jitter envelope
  // covers every original point and filtering preserves source/tie order.
  let column=items;
  const narrow=items.length>16;
  const prior=partial.get(key);
  partial.delete(key);
  let cursor=0;
  for(let u=16*i;u<16*i+16;u+=stride){
   work.columns++;
   if(prior&&fine===prior.tile.fine){
    const saved=prior.tile.rows;
    const first=cursor;
    while(cursor<saved.length&&saved[cursor].x<2*u+2)cursor++;
    if(!(prior.mask&(1<<(u-16*i)))){
     for(let k=first;k<cursor;k++)rows.push(saved[k]);
     work.hits++;work.rowReuse+=cursor-first;
     continue;
    }
   }
   for(let v=16*j;v<16*j+16;v+=stride){
    const major=!((u|v)&1),seed=Math.imul(u,314927)^Math.imul(v,803551);
    const x=2*u+.12+1.76*nwGroundHash(311,u,v),y=2*v+.12+1.76*nwGroundHash(317,u,v);
    if(narrow&&v===16*j){
     const left=2*u;
     column=items.filter(s=>s.x1+14>=left&&s.x0-14<=left+2);
    }
    const q=distances(column,x,y);
    if(!q)continue;
    q.seed=seed;q.major=major;
    q.p=.59*nwGroundNoise(407,x/7,y/7,256)+.41*nwGroundNoise(131,x/2.9,y/2.9,256);
    q.h=nwGroundHash(101,u,v);q.mix=nwGroundHash(253,u,v);
    q.angle=nwGroundHash(391,u,v)*6.283;
    rows.push(q);
   }
  }
  // Empty fringe cells contribute neither ink nor sprites. Keep the
  // finite pool for reusable samples when the whole survey is visible.
  if(!rows.length){work.sparse++;return null}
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
  // Incomplete entries share the same ceiling as fully reusable ones.
  while(partial.size&&tiles.size+partial.size>=limit)partial.delete(partial.keys().next().value);
  tiles.set(key,{i,j,fine,rows});
  return rows;
 }
 // A new plan may differ in just one parcel. Share only immutable samples,
 // never paint surfaces or eviction state. Order determines equal-distance
 // ties. Compare rings including holes and all inputs used by distances().
 function ring(a,b){return a===b||a.length===b.length&&a.every((p,i)=>p.x===b[i].x&&p.y===b[i].y)}
 function compatible(a,b){
  if(a===b)return true;
  if(!a||!b||a.length!==b.length)return false;
  return a.every((s,i)=>sameItem(s,b[i]));
 }
 function sameItem(s,t){
   if(s.k!==t.k||s.x0!==t.x0||s.x1!==t.x1||s.y0!==t.y0||s.y1!==t.y1)return false;
   if(s.k==='mask')return ring(s.p.outer,t.p.outer)&&s.p.holes.length===t.p.holes.length&&
    s.p.holes.every((h,j)=>ring(h,t.p.holes[j]));
   if(s.x!==t.x||s.y!==t.y||s.dx!==t.dx||s.dy!==t.dy||s.r!==t.r||s.inv!==t.inv)return false;
   const m=s.meta,n=t.meta;
   if(s.k==='water')return m.side===n.side&&m.kind===n.kind&&m.wetland===n.wetland;
   if(s.k==='rim')return m.side===n.side&&m.area.id===n.area.id&&m.area.riseMm===n.area.riseMm;
   return m===n;
 }
 if(previous&&compatible(previous.wide,wide)){
  for(const [key,tile] of previous.tiles){
   const a=previous.bins.get(key)??[],b=bins.get(key)??[];
   let first=0,last=a.length,end=b.length;
   while(first<last&&first<end&&sameItem(a[first],b[first]))first++;
   if(first===last&&first===end){tiles.set(key,tile);continue}
   // Only the unmatched middle can change the ordered distance query.
   // Cover both old and new bounds and include the full jitter envelope.
   while(last>first&&end>first&&sameItem(a[last-1],b[end-1])){last--;end--}
   let mask=0;
   function cover(items,stop){
    for(let n=first;n<stop&&mask!==65535;n++){
     const item=items[n];
     const rim=item.k==='rim';
     const edge=rim?Math.abs(item.dy)+16*Math.abs(item.dx)+15.000001*Math.hypot(item.dx,item.dy):0;
     for(let u=0;u<16;u++){
      const x=32*tile.i+2*u;
      if(item.x1+14<x||item.x0-14>x+2)continue;
      // Bound the entire 2 by 32 m column against each changed line.
      if(rim&&Math.abs((x+1-item.x)*item.dy-(32*tile.j+16-item.y)*item.dx)>edge)continue;
      mask|=1<<u;
     }
    }
   }
   cover(a,last);cover(b,end);
   if(!mask)tiles.set(key,tile);
   else if(mask!==65535)partial.set(key,{tile,mask});
  }
  timer?.count('habitatShared',tiles.size);
 }
 // Avoid retaining a chain of older plans in the tile function closure.
 timer?.count('habitatFringe',fringe);
 previous=null;timer=null;
 const value={land,woods,bins,wide,begin,tile,tiles};
 r20Plans.set(plan,value);
 return value;
}
