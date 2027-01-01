// RDA-16. Water retains its original polygon and physics. Walk each ring
// in metres, including islands. Positive transverse offsets are dry.
const shoreShapes=new WeakMap();
function livingBanks(body){
 const saved=shoreShapes.get(body);
 if(saved)return saved;
 const rings=[],kind=body.waterKind??'lake',seed=nwGroundSeed((body.id??'').split(':').at(-1));
 for(const poly of body.polygons){
  let wetland=false;
  for(const ring of [poly.outer,...poly.holes]){
   const island=ring!==poly.outer,segs=[];
   let total=0,twice=0;
   for(let i=0;i<ring.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length],dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy);
    if(!length)continue;
    segs.push({p,q,length,s:total,u:dx/length,v:dy/length});
    total+=length;twice+=p.x*q.y-p.y*q.x;
   }
   if(!total)continue;
   if(!island)wetland=kind==='lake'&&Math.abs(twice)*2*Math.PI<.48*total*total;
   const side=(island?-1:1)*Math.sign(twice),salt=nwGroundHash(seed,rings.length,91)*6.28;
   function sample(s,offset=0){
    s=(s%total+total)%total;
    let l=0,r=segs.length;
    while(l+1<r){const m=(l+r)>>1;if(segs[m].s<=s)l=m;else r=m}
    const {p,u,v,s:start}=segs[l],d=s-start;
    return {x:p.x+u*d+side*v*offset,y:p.y+v*d-side*u*offset,u,v};
   }
   // Bends are measured at a physical scale, independent of vertex count.
   const probe=Math.min(total/9,6.8);
   function conditions(s,p){
    const a=sample(s-probe),b=sample(s+probe);
    const x=p.x-a.x,y=p.y-a.y,u=b.x-p.x,v=b.y-p.y;
    const bend=side*(x*v-y*u)/(Math.hypot(x,y)*Math.hypot(u,v)||1);
    const exposure=.5+.29*Math.cos(.147*p.x+.072*p.y+salt)+.21*Math.sin(.176*p.y-.029*p.x-salt);
    const fen=wetland||kind==='lake'&&!island&&bend>.45&&exposure<.28;
    const habitat=kind==='ocean'?'coastal':kind==='river'?'river':fen?'wetland':'freshwater';
    return {bend,exposure,habitat};
   }
   // Flat drawn channels have no authored flow vector. Use opposed banks
   // between distant tips. Where a fall provides a direction, respect it.
   let start=0,end=0;
   if(kind==='river'){
    function far(p){
     let best=segs[0],d=-1;
     for(const seg of segs){
      const r=(p.x-seg.p.x)**2+(p.y-seg.p.y)**2;
      if(r>d){d=r;best=seg}
     }
     return best;
    }
    let a=far(ring[0]),b=far(a.p);
    const fall=body.falls?.[0],lip=fall?.lip;
    const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y;
    const dot=lip?.length>1?Math.sign(fall.riseMm)*(dx*(lip.at(-1).y-lip[0].y)-dy*(lip.at(-1).x-lip[0].x)):(Math.abs(dy)>Math.abs(dx)?-dy:dx);
    if(dot<0)[a,b]=[b,a];
    start=a.s;end=b.s;
   }
   const forward=s=>(s-start+total)%total<(end-start+total)%total?1:-1;
   rings.push({segs,ring,poly,island,kind,wetland,side,total,sample,conditions,forward,salt});
  }
 }
 shoreShapes.set(body,rings);
 return rings;
}
