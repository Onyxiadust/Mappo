// labels · contours
import {
  goldDepth,
} from "../../elevation/render/terrace-style.js";
import {
  layout10d, rel10dContours,
} from "../../elevation/terrain/contours.js";
import {
  slopeSettings, wallShare,
} from "../../elevation/render/shoulders.js";

export function rel10dDraw(field,out,xy,camera,width,height,plan,gold,insetX=0,insetY=0,overlay=null){
 // The renderer projects a vertical cliff face into screen space. Mask
 // the full face and lip so different levels never look like one line.
 const {ink}=field;
 const matrix=out.getTransform();
 const w=Math.max(1,Math.ceil(width*Math.abs(matrix.a))),h=Math.max(1,Math.ceil(height*Math.abs(matrix.d)));
 if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h}
 const ctx=ink.getContext('2d');
 ctx.setTransform(w/width,0,0,h/height,0,0);ctx.clearRect(0,0,width,height);
 const rims=field.bands.filter(b=>gold||wallShare(b.id)>0).map(b=>{
  const points=b.ring.map(xy),x=points.map(p=>p.x),y=points.map(p=>p.y);
  const drop=(gold&&b.rise>0?goldDepth(slopeSettings.get(b.id)):wallShare(b.id))*Math.min(34,Math.min(Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y))*.24,2+3*Math.sqrt(Math.abs(b.rise)*camera.zoom));
  return {points,drop};
 });
 function finish(){
  ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
  ctx.strokeStyle='#000';ctx.lineWidth=6;ctx.lineJoin='round';
  for(const {points,drop} of rims){
   const path=new Path2D();
   points.forEach((p,i)=>i?path.lineTo(p.x,p.y):path.moveTo(p.x,p.y));path.closePath();
   ctx.save();ctx.beginPath();ctx.rect(-1,-1,width+2,height+2);
   for(const [i,p] of points.entries())i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);
   ctx.closePath();ctx.clip('evenodd');
   for(let j=0;j<points.length;j++){
    const p=points[j],q=points[(j+1)%points.length];
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
    ctx.lineTo(q.x+drop*.38,q.y+drop);ctx.lineTo(p.x+drop*.38,p.y+drop);
    ctx.closePath();ctx.fill();ctx.stroke();
   }
   ctx.restore();ctx.stroke(path);
  }
  ctx.restore();ctx.restore();out.drawImage(ink,0,0,width,height);
 }
 const {img,lines}=field;
 const corner=xy({x:-layout10d.width/2,y:layout10d.height/2});
 ctx.save();
 if(!gold)ctx.drawImage(img,corner.x,corner.y,layout10d.width*camera.zoom,layout10d.height*camera.zoom);
 if(!rel10dContours){finish();return}
 const screen=([x,y])=>xy({x,y}),candidates=[];
 for(const major of [false,true]){
  ctx.beginPath();
  for(const {level,points} of lines){
   if((level%5===0)!==major)continue;
   const a=screen(points[0]),b=screen(points[1]);
   ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
   if(major||camera.zoom>2.3)candidates.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,level,major,span:Math.hypot(b.x-a.x,b.y-a.y)});
  }
  ctx.lineWidth=major?1.45:.85;ctx.strokeStyle=major?'#664627b0':'#61462869';ctx.stroke();
 }
 // Label only a few well-spaced segments. The native cliff face
 // represents the intervening heights of an abrupt step.
 const avoid=[];
 for(const area of plan.areas){
  if(!['parcel','building','settlement'].includes(area.kind))continue;
  for(const poly of area.polygons){
   const pts=poly.outer.map(xy),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
   avoid.push([Math.min(...xs)-30,Math.max(...xs)+30,Math.min(...ys)-38,Math.max(...ys)+38]);
  }
 }
 for(const r of plan.roads){
  const pad=20+r.width*camera.zoom/2;
  for(let i=1;i<r.points.length;i++){
   const a=xy(r.points[i-1]),b=xy(r.points[i]);
   avoid.push([Math.min(a.x,b.x)-pad,Math.max(a.x,b.x)+pad,Math.min(a.y,b.y)-pad,Math.max(a.y,b.y)+pad]);
  }
 }

 candidates.sort((a,b)=>b.major-a.major||b.span-a.span);
 // The immutable candidates belong to the padded map. Only the
 // visible rectangle and spacing decisions change after a short pan.
 function place(left,top,w,h){
 const taken=[];
 for(const p of candidates){
  if(p.x<left+30||p.x>left+w-30||p.y<top+28||p.y>top+h-45||p.span<4)continue;
  if(avoid.some(([l,r,t,b])=>p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b))continue;
  if(taken.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<(p.level===q.level?310:154)))continue;
  if(rims.some(({points,drop})=>points.some((a,i)=>{
   const b=points[(i+1)%points.length],u=b.x-a.x,v=b.y-a.y;
   const t=Math.min(1,Math.max(0,((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v)));
   return Math.hypot(p.x-a.x-t*u,p.y-a.y-t*v)<23+drop;
  })))continue;
  taken.push(p);
 }
 return taken;
 }
 function draw(ctx,items){
 ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const p of items){
  ctx.fillStyle='#fff8e5ea';ctx.beginPath();ctx.roundRect(p.x-17,p.y-8,34,16,6);ctx.fill();
  ctx.fillStyle='#584026';ctx.fillText(p.level+' m',p.x,p.y+.5);
 }
 }
 if(overlay){
  let items=[],lastX,lastY;
  overlay.paintContours=(target,x,y,scale,w,h,settled)=>{
   if(settled&&(x!==lastX||y!==lastY)){
    items=place(x,y,w,h);lastX=x;lastY=y;
   }
   target.save();
   target.scale(scale,scale);target.translate(-x,-y);
   draw(target,items);target.restore();
  };
 }else draw(ctx,place(insetX,insetY,width-2*insetX,height-2*insetY));
 finish();
}
