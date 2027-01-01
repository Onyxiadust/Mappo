// house stamp · town-generator.js / nwCreateTownEngine


export function nwChooseHouseStamp(stamps,site,entry,n,size,add,m,blocked=null){
 if(!stamps||size('stamp-share',100)>=stamps.percent)return null;
 stamps.requested++;
 const {templates,used}=stamps;
 if(!templates.length)return null;
 const first=size('stamp-choice',templates.length);
 for(let i=0;i<templates.length;i++){
  m.spend();const t=templates[(first+i)%templates.length];
  const fits=t.polygons.every(p=>p.outer.every(v=>{
   m.spend();
   const x=entry.x+n.y*v.x+n.x*v.y,y=entry.y-n.x*v.x+n.y*v.y;
   return site.ring.every((a,k)=>{
    m.spend();const b=site.ring[(k+1)%site.ring.length],dx=b.x-a.x,dy=b.y-a.y;
    return dx*(y-a.y)-dy*(x-a.x)>=.6*Math.sqrt(dx*dx+dy*dy);
   });
  }));
  if(!fits||blocked?.(t))continue;
  if(!used.has(t.key)){
   used.add(t.key);
   if(t.imageKey){
    if(!stamps.imageIds.has(t.imageKey)){
     const image=stamps.images.get(t.imageKey);
     const key='z:image:'+stamps.prefix+used.size;
     add(key,'imageResource',{kind:'resource'},{imagery:image});
     stamps.imageIds.set(t.imageKey,key);
    }
    t.payload.imageResourceId=stamps.imageIds.get(t.imageKey);
   }
   add(t.key,'assetDefinition',{kind:'localArea',polygons:t.polygons,transform:{x:0,y:0,z:0,rotation:0}},t.payload);
  }
  stamps.placed++;
  // Do not alias a mutable instance to its library definition or neighbours.
  const ring=r=>r.map(v=>{m.spend();return {...v};});
  const copy=ps=>ps.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}));
  const payload={...t.payload,ports:t.payload.ports.map(p=>({...p,point:{...p.point}}))};
  if(t.imageKey){
   const p=t.payload.imagePlacement;
   payload.imagePlacement={...p,...(p.warp?{warp:{polygons:copy(p.warp.polygons)}}:{})};
  }
  return {...t,payload,polygons:copy(t.polygons)};
 }
 return null;
}
