// Partition the symmetric difference at every vertex and crossing.
// Between successive cuts each boundary is linear, so midpoint integration
// is exact even for a drag which gains and loses equal areas.
export function nwSettlementDelta(before,after){
 const cuts=new Set();
 function lines(ring){
  const edges=[];
  for(const [i,a] of ring.entries()){
   const b=ring[(i+1)%ring.length];
   cuts.add(a.x);
   if(a.x===b.x)continue;
   const slope=(b.y-a.y)/(b.x-a.x);
   edges.push({l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),slope,y:x=>a.y+slope*(x-a.x)});
  }
  return edges;
 }
 const was=lines(before[0]?.outer??[]),now=lines(after[0].outer);
 for(const a of was)for(const b of now){
  const l=Math.max(a.l,b.l),r=Math.min(a.r,b.r);
  if(l>=r||a.slope===b.slope)continue;
  const x=l+(b.y(l)-a.y(l))/(a.slope-b.slope);
  if(x>l&&x<r)cuts.add(x);
 }
 const xs=[...cuts].sort((a,b)=>a-b),bands=[];
 let gained=0,lost=0;
 for(let i=1;i<xs.length;i++){
  const l=xs[i-1],r=xs[i],x=(l+r)/2;
  const edges=[...was,...now].filter(e=>e.l<x&&e.r>x).sort((a,b)=>a.y(x)-b.y(x));
  let old=false,current=false,low;
  for(const high of edges){
   if(old!==current){
    const area=(r-l)*(high.y(x)-low.y(x));
    if(old)lost+=area;
    else if(area>0){gained+=area;bands.push({l,r,low,high});}
   }
   if(was.includes(high))old=!old;else current=!current;
   low=high;
  }
 }
 return {gained,lost,bands,before};
}

// A density prefix may stop between a ramp and the first usable street.
// Walk back through the growth order to retain only connected approaches.
export function nwServedStreets(edges){
 if(!edges.some(e=>e.ramp))return edges;
 const served=new Set(),kept=[];
 for(let i=edges.length-1;i>=0;i--){
  const e=edges[i];
  if(e.ramp&&!served.has(e.b))continue;
  served.add(e.a);served.add(e.b);
  kept.push(e);
 }
 return kept.reverse();
}

// A frontier starts on real junctions. Every accepted branch supplies
// the next set of junctions. Subsequent passes can go around obstructions.
export function nwGrowEdges(refill,nearby,join,width,inside,draw){
 const {bands,roads,room}=refill.expansion;
 if(!roads||!refill.anchors.length||room<5)return;
 const anchors=refill.anchors.slice(),segments=[];
 for(const {points} of nearby)for(let i=1;i<points.length;i++)segments.push([points[i-1],points[i]]);
 const round=t=>Math.round(t*1000)/1000||0;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function separation(p,a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
 }
 const pitch=32-roads*.17;
 // Bucket targets by street spacing. A frontier only needs to reconsider
 // cells close enough to connect, even on the largest maps.
 const cells=new Map();
 const cell=t=>Math.floor(t/pitch);
 function visit(p,radius,fn){
  for(let x=cell(p.x-radius);x<=cell(p.x+radius);x++)
   for(let y=cell(p.y-radius);y<=cell(p.y+radius);y++)fn(x+','+y);
 }
 const route=refill.route??(()=> 'ordinary');
 const sites=[];
 for(const {l,r,low,high} of bands){
  const columns=Math.ceil((r-l)/7);
  for(let i=0;i<columns;i++){
   const x=l+(r-l)*(i+.5)/columns,h=high.y(x)-low.y(x);
   if(h<width)continue;
   const rows=Math.max(3,Math.ceil(h/6));
   for(let j=0;j<rows;j++){
    const p={x:round(x),y:round(low.y(x)+(j+.5)*h/rows)};
    if(!inside(p)||refill.blocked(p,p,width)||!route(p,p,width))continue;
    let gap=Infinity;
    for(const [a,b] of segments)gap=Math.min(gap,separation(p,a,b));
    if(gap<pitch*.48)continue;
    const key=cell(p.x)+','+cell(p.y);
    if(!cells.has(key))cells.set(key,[]);
    // A fresh street seed can vary comparable routes without changing
    // spacing, legal landings or the stable slider and boundary order.
    const site={p,gap,bias:draw?(draw(sites.length,'frontier')-.5)*pitch*.22:0};
    cells.get(key).push(site);
    sites.push(site);
   }
  }
 }
 // Prefer long clear runs with room for at least one row of homes.
 // Near the end of a narrow wedge a centerline can waste both verges.
 const useful=(a,b,d)=>{
  const dx=(b.x-a.x)/d,dy=(b.y-a.y)/d;
  for(let t=d-2.5;t>=2;t-=4){
   for(const side of [-1,1]){
    const at=(x,y)=>({x:a.x+dx*x-dy*y*side,y:a.y+dy*x+dx*y*side});
    const v=width/2+.65;
    const outer=[at(t-2,v),at(t+2,v),at(t+2,v+4.5),at(t-2,v+4.5)];
    if(outer.every(inside)&&!refill.unsafe([{outer,holes:[]}]))return true;
   }
  }
  return false;
 };
 // A ramp contributes a landing for the next wave, never frontage.
 // Space approaches locally so a distant part of the same ridge can
 // still serve another branch or a descent on the far side.
 const landings=new Map();
 let start=0;
 while(start<anchors.length){
  const end=anchors.length;
  const candidates=[];
  const connect=(a,site,d)=>candidates.push({site,a,d,score:site.bias+Math.min(site.gap,pitch)-Math.abs(pitch*1.55-d)*.24});
  for(let i=start;i<end;i++){
   const a=anchors[i];
   visit(a,pitch*2,key=>{
    for(const site of cells.get(key)??[]){
     if(site.gap<pitch*.48)continue;
     const d=distance(a,site.p);
     if(d<=pitch*2)connect(a,site,d);
    }
   });
  }
  // A long crossing of the old reserve may be the only way out.
  if(!start&&!candidates.length)for(const site of sites){
   let closest=Infinity,root;
   for(const a of anchors){
    const d=distance(a,site.p);
    if(d<closest){closest=d;root=a;}
   }
   connect(root,site,closest);
  }
  candidates.sort((a,b)=>b.score-a.score);
  for(const {site,a,d} of candidates){
   if(site.gap<pitch*.48||d<4||refill.blocked(a,site.p,width))continue;
   const step=route(a,site.p,width);
   if(!step||landings.get(step)?.some(p=>distance(p,site.p)<2*pitch))continue;
   const ramp=step!=='ordinary';
   if(!ramp&&!useful(a,site.p,d))continue;
   if(!join(a,site.p,ramp))continue;
   if(ramp){
    if(!landings.has(step))landings.set(step,[]);
    landings.get(step).push(site.p);
   }
   anchors.push(site.p);
   if(2*(anchors.length-refill.anchors.length)+5>room)return;
   visit(site.p,d+pitch,key=>{
    for(const other of cells.get(key)??[])other.gap=Math.min(other.gap,separation(other.p,a,site.p));
   });
  }
  start=end;
 }
 // Connect secondary fronts when the shortcut has independent frontage.
 // Never close a loop through an existing building, protected path or rim.
 const base=refill.anchors.length;
 let remaining=room-2*(anchors.length-base)-3;
 for(let i=base;remaining>0&&i<anchors.length;i++){
  const a=anchors[i];
  for(let j=0;j<i;j++){
   const b=anchors[j],d=distance(a,b);
   if(d<pitch*.7||d>pitch*1.45||!useful(a,b,d))continue;
   if(route(a,b,width)==='ordinary'&&join(a,b)){remaining--;break;}
  }
 }
}
