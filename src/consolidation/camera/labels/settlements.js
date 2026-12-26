// labels · settlements
import {
  nwWorldToScreen,
} from "mappo:native";

export function nwDrawSettlementBorders(ctx,areas,allowed,selected,hover,camera,width,height,cache=null){
 ctx.save();ctx.lineJoin='round';
 for(const a of areas){
  if(a.kind!=='settlement'||!allowed.has(a.id))continue;
  const active=selected===a.id,lit=active||hover===a.id;
  if(cache&&!lit&&typeof Path2D==='function'){
   let entry=cache.get(a);
   if(!entry){
    const path=new Path2D(),boxes=[];
    for(const polygon of a.polygons)for(const ring of [polygon.outer,...polygon.holes]){
     let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
     for(let i=0;i<ring.length;i++){
      const p=nwWorldToScreen(ring[i],camera,width,height);
      l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y);
      if(i)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y);
     }
     path.closePath();boxes.push({l,r,t,b});
    }
    entry={path,boxes,x:camera.x,y:camera.y};cache.set(a,entry);
   }
   const dx=(entry.x-camera.x)*camera.zoom,dy=(camera.y-entry.y)*camera.zoom;
   if(!entry.boxes.some(q=>q.r+dx>=-3&&q.l+dx<=width+3&&q.b+dy>=-3&&q.t+dy<=height+3))continue;
   ctx.save();ctx.translate(dx,dy);ctx.setLineDash([5,4]);ctx.lineWidth=1.25;
   ctx.strokeStyle='rgba(44,83,69,.72)';ctx.stroke(entry.path);ctx.restore();
   continue;
  }
  ctx.beginPath();
  for(const polygon of a.polygons)for(const ring of [polygon.outer,...polygon.holes]){
   for(let i=0;i<ring.length;i++){
    const p=nwWorldToScreen(ring[i],camera,width,height);
    if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
   }
   ctx.closePath();
  }
  ctx.setLineDash([]);
  if(lit){ctx.lineWidth=active?5:4;ctx.strokeStyle='#fffef7d9';ctx.stroke();}
  else ctx.setLineDash([5,4]);
  ctx.lineWidth=active?3:lit?2:1.25;
  ctx.strokeStyle=active?'#087b83':lit?'#c46b10':'rgba(44,83,69,.72)';ctx.stroke();
 }
 ctx.restore();
}
