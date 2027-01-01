// model · records
import {
  lifeSizes,
} from "../catalog/sizes.js";

export function yardAnchor(lot){
 const ring=lot.polygons[0].outer;
 return {x:ring.reduce((s,p)=>s+p.x,0)/ring.length,y:ring.reduce((s,p)=>s+p.y,0)/ring.length};
}

export function yardRecord(o,anchor){
 const center=o.center??(o.a?{x:(o.a.x+o.b.x)/2,y:(o.a.y+o.b.y)/2}:o);
 const raw=o.a?[o.a,o.b,...(o.leaves??[])]:o.path??[];
 return {...(o.appearance?{variant:o.rotationDegrees}:{}),kind:o.style??o.appearance.key,x:center.x-anchor.x,y:center.y-anchor.y,
  size:o.radius??o.size??Math.hypot(o.b.x-o.a.x,o.b.y-o.a.y),
  turn:o.rotationDegrees??(o.angle??0)*180/Math.PI,scale:1,
  points:raw.map(p=>({x:p.x-center.x,y:p.y-center.y}))};
}

export function yardObject(parcelId,anchor,r,index){
 const x=anchor.x+r.x,y=anchor.y+r.y,theta=r.turn*Math.PI/180;
 const c=Math.cos(theta)*r.scale,s=Math.sin(theta)*r.scale;
 const points=r.points.map(p=>({x:x+c*p.x-s*p.y,y:y+s*p.x+c*p.y}));
 const item={parcelId,anchor,r,index,x,y,points};
 if(Object.hasOwn(r,"closed"))return {...item,line:true};
 if(Object.hasOwn(lifeSizes,r.kind))item.life=true;
 else if(['oak','shrub'].includes(r.kind)){
  item.plant={id:parcelId.split(":").at(-1)+"/"+(r.variant??r.turn),parcelId,x,y,radius:r.size*r.scale,rotationDegrees:r.turn,appearance:{kind:'builtin',key:r.kind}};
 }else if(['potager','hedge','flowers'].includes(r.kind)){
  item.garden={parcelId,style:r.kind,seed:Number(parcelId.split(':').at(-1))>>>0,center:{x,y},size:r.size,angle:theta,
   path:points.map(p=>({x:x+(p.x-x)/r.scale,y:y+(p.y-y)/r.scale}))};
 }else item.fence={parcelId,style:r.kind,a:points[0],b:points[1],leaves:points.slice(2)};
 return item;
}
