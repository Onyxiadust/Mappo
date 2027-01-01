'use strict';
const {fixtures}=require('./common.cjs');
function inside({x,y},ring){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;
 }
 return hit;
}
function target(){
 const w=JSON.parse(fixtures('Crownreach')).project.world;
 const areas=w.entities.filter(e=>['settlement','region'].includes(e.kind));
 let best;
 for(const e of w.entities){
  if(e.kind!=='building'||e.payload.functionalClass!=='access-required')continue;
  const t=e.geometry.transform,cos=Math.cos(t.rotation),sin=Math.sin(t.rotation);
  const point={x:t.x-3*sin,y:t.y+3*cos,zoom:14};
  const hits=areas.filter(a=>a.geometry.polygons.some(p=>inside(point,p.outer)&&!p.holes.some(h=>inside(point,h))));
  if(!hits.some(a=>a.kind==='settlement')||!hits.some(a=>a.kind==='region'))continue;
  if(!best||hits.length>best.hits.length)best={id:e.id,point,hits:hits.map(a=>[a.kind,a.id])};
 }
 return best;
}
module.exports=target;
