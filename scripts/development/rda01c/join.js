function edgeFoot(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
 const point=lineLerp(a,b,t);
 return {point,t,d:lineDistance(point,p)};
}
function closestEdge(p,pts,closed){
 let best=null;
 for(let i=0;i<pts.length-(closed?0:1);i++){
  const q=edgeFoot(p,pts[i],pts[(i+1)%pts.length]);
  if(!best||q.d<best.d)best={...q,edge:i};
 }
 return best;
}
function gateBlocks(r,pts,q){
 const gate=r.gates?.find(g=>g.edge===q.edge);
 if(!gate)return false;
 const gap=gateSpan(pts[q.edge],pts[(q.edge+1)%pts.length],gate.t,r.scale);
 return lineDistance(q.point,gap.center)<lineDistance(gap.a,gap.center)+.22*r.scale;
}
function lineSnap(items,p,z,skip){
 let vertex,edge;
 for(const i of items){
  if(!i.line||i===skip)continue;
  for(const q of i.points){
   const d=lineDistance(p,q);
   if(d*z<=10&&(!vertex||d<vertex.d))vertex={point:q,d};
  }
  if(vertex)continue;
  const hit=closestEdge(p,i.points,i.r.closed);
  if(hit&&hit.d*z<=7&&(!edge||hit.d<edge.d)&&!gateBlocks(i.r,i.points,hit))edge=hit;
 }
 return vertex||edge;
}
function gateOK(r){
 if(!r.gates)return true;
 const count=r.points.length-(r.closed?0:1);
 return Object.hasOwn(r,'closed')&&!isBorder(r.kind)&&r.gates.length>0&&new Set(r.gates.map(g=>g.edge)).size===r.gates.length&&
 r.gates.every(g=>Number.isInteger(g.edge)&&g.edge>=0&&g.edge<count&&g.t>0&&g.t<1);
}
function gateSpan(a,b,t,scale){
 const len=lineDistance(a,b),w=Math.min(.92*scale/len,.39),mid=Math.min(1-w,Math.max(w,t));
 return {a:lineLerp(a,b,mid-w),b:lineLerp(a,b,mid+w),center:lineLerp(a,b,mid),mid};
}
function paintGate(ctx,span,view,stone){
 const {camera,width,height}=view;
 const [a,b]=[span.a,span.b].map(p=>nwWorldToScreen(p,camera,width,height));
 const len=lineDistance(a,b);
 if(len<1)return;
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));ctx.scale(len,len);
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 const dark='#472e21';
 rect(.04,-.04,1,.21,'rgba(55,36,20,.3)');
 for(let i=0;i<2;i++){
  ctx.save();if(i){ctx.translate(1,0);ctx.scale(-1,1)}
  rect(.05,-.10,.442,.20,dark);
  for(let k=0;k<6;k++)rect(.063+k*.07,-.083,.064,.166,k%2?'#b47642':'#ce9357');
  ctx.strokeStyle=dark;ctx.lineWidth=.027;ctx.beginPath();ctx.moveTo(.08,.075);ctx.lineTo(.47,-.075);ctx.stroke();
  rect(.055,-.099,.43,.024,'#f4cf8e');rect(.42,-.04,.06,.08,'#503c2b');
  rect(-.10,-.135,.20,.27,dark);rect(-.08,-.115,.16,.195,stone?'#b6a183':'#976234');
  rect(-.066,-.10,.132,.131,stone?'#dfcfb4':'#dcaf70');
  rect(-.066,-.10,.132,.022,'#ffedbc');ctx.restore();
 }
 ctx.restore();
}
// Match exact contacts only. Geometry stays in its existing save scope.
function joinedRows(lot,id,rows,index,record,change){
 const path=yardObject(id,lot.anchor,record,index).points;
 const contacts=change?[path[change.index]]:path;
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(index===i||!Object.hasOwn(r,'closed'))continue;
  let pts=yardObject(id,lot.anchor,r,i).points,updated=r;
  if(change?.from){
   const next=pts.map(p=>lineDistance(change.from,p)<1e-6?contacts[0]:p);
   if(next.some((p,j)=>p!==pts[j])){
    updated=makeLine(r.kind,next,r.closed,lot.anchor,r);
    if(!updated)return null;
    pts=next;
   }
  }
  for(const p of contacts){
   if(pts.length>=lineLimit||pts.some(q=>lineDistance(p,q)<.001*r.scale))continue;
   const q=closestEdge(p,pts,r.closed);
   if(!q||q.d>1e-6||gateBlocks(updated,pts,q))continue;
   pts.splice(q.edge+1,0,p);
   updated=makeLine(r.kind,pts,r.closed,lot.anchor,updated);
   if(!updated)return null;
  }
  rows[i]=updated;
 }
 return rows;
}
