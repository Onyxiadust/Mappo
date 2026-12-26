const linearDecor=new Set(['stone','rail','picket','corner','hedge','flowers']);
const isBorder=k=>k==='hedge'||k==='flowers';
const lineDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lineLerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function lineEdges(points,loop){
 return loop?[...points,points[0]]:points;
}
function lineControls(item){
 if(item.line)return item.points;
 if(item.fence)return item.points.slice(0,2);
 // Thin dense artwork samples for legacy beds without changing their saved shape.
 const a=item.points;
 if(a.length<=6)return a;
 return Array.from({length:6},(_,j)=>a[Math.round(j*(a.length-1)/5)]);
}
function decorHandles(points,closed,view){
 const {camera,width,height}=view,screen=points.map(p=>nwWorldToScreen(p,camera,width,height));
 const marks=screen.map((p,i)=>({...p,i}));
 for(let j=0;j<screen.length-(closed?0:1);j++){
  const a=screen[j],b=screen[(j+1)%screen.length];
  if(lineDistance(a,b)>36)marks.push({...lineLerp(a,b,.5),i:j+1,plus:true});
 }
 return marks;
}
function paintDecorHandles(ctx,marks,index,editing){
 ctx.save();
 for(const p of marks){
  if(p.plus&&!editing)continue;
  const active=p.i===index&&!p.plus;
  ctx.beginPath();ctx.arc(p.x,p.y,p.plus?9:active?7:5,0,2*Math.PI);
  ctx.fillStyle=p.plus?'#11695f':active?'#ffce72':'#fafff9';ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle=p.plus?'#fcfff6':'#146860';ctx.stroke();
  if(p.plus){
   ctx.beginPath();ctx.moveTo(p.x-4,p.y);ctx.lineTo(p.x+4,p.y);ctx.moveTo(p.x,p.y-4);ctx.lineTo(p.x,p.y+4);ctx.stroke();
  }
 }
 ctx.restore();
}
// Reuse short garden illustrations, so a long, thin border never needs a map-sized texture.
const borderStrips=new Map();
function paintDecorLine(ctx,kind,points,loop,view,scale=1){
 const {width,height,camera}=view,z=camera.zoom,chain=lineEdges(points,loop);
 if(!points.length||z<.65)return;
 const fences=[];
 for(let j=1;j<chain.length;j++){
  const a=chain[j-1],b=chain[j],length=lineDistance(a,b);
  if(length<.001)continue;
  const u=nwWorldToScreen(a,camera,width,height),v=nwWorldToScreen(b,camera,width,height);
  if(Math.max(u.x,v.x)<-z*scale||Math.min(u.x,v.x)>width+z*scale||Math.max(u.y,v.y)<-z*scale||Math.min(u.y,v.y)>height+z*scale)continue;
  if(!isBorder(kind)){
   let leaves;
   if(kind==='corner'){
    const d=Math.min(.45,length*.25);
    leaves=[d,d*2].map(t=>({x:a.x+((b.x-a.x)*t-(b.y-a.y)*.34)/length,y:a.y+((b.y-a.y)*t+(b.x-a.x)*.34)/length}));
   }
   fences.push({a,b,style:kind,leaves});continue;
  }
  ctx.save();ctx.translate(u.x,u.y);ctx.rotate(Math.atan2(v.y-u.y,v.x-u.x));
  if(z*scale<4){
   ctx.lineCap='round';ctx.lineWidth=.62*z*scale;ctx.strokeStyle=kind==='hedge'?'#56672e':'#99935e';
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length*z,0);ctx.stroke();
  }else{
   const n=Math.ceil(length/(4.8*scale)),span=length*z/n;
   for(let k=0;k<n;k++){
    const pos=lineLerp(u,v,(k+.5)/n),pad=span+z*scale;
    if(pos.x < -pad||pos.x>width+pad||pos.y < -pad||pos.y>height+pad)continue;
    const key=kind+((j+k)%5);
    if(!borderStrips.has(key)){
     const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(372,96):document.createElement('canvas');
     tile.width=372;tile.height=96;
     const g=tile.getContext('2d');g.translate(186,48);g.scale(60,-60);
     paintParcelGarden(g,{style:kind,seed:111+(j+k)%5,size:4.8,center:{x:0,y:0},path:Array.from({length:21},(_,i)=>({x:(i-10)*.24,y:0}))});
     borderStrips.set(key,tile);
    }
    const w=span/4.8;
    ctx.drawImage(borderStrips.get(key),k*span-.7*w,-.8*z*scale,6.2*w,1.6*z*scale);
   }
  }
  ctx.restore();
 }
 if(fences.length)drawParcelFences(ctx,fences,view);
}
// Only a whole route contained by one plot follows that plot.
function lineParcel(plan,points,loop){
 if(!points.length)return null;
 const lot=decorParcel(plan,points[0]);
 if(!lot)return null;
 const m=nwCreateStructureMeter(),path=lineEdges(points,loop);
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j];
  if(nwGeometryPointLocation(b,lot.polygons,m)==='outside')return null;
  const ts=[0,1],dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
  if(!d)continue;
  for(const poly of lot.polygons)for(const ring of [poly.outer,...poly.holes])for(let i=0;i<ring.length;i++){
   const u=ring[i],v=ring[(i+1)%ring.length],rel=nwGeoSegment(a,b,u,v,m);
   if(rel==='cross')return null;
   if(rel!=='disjoint')for(const p of [u,v]){
    const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/d;
    if(t>0&&t<1)ts.push(t);
   }
  }
  ts.sort((x,y)=>x-y);
  for(let i=1;i<ts.length;i++)if(ts[i]>ts[i-1]&&nwGeometryPointLocation(lineLerp(a,b,(ts[i]+ts[i-1])/2),lot.polygons,m)==='outside')return null;
 }
 return lot;
}
const lineLimit=256;
function validLine(r){
 if(!linearDecor.has(r.kind)||r.points.length<(r.closed?3:2)||r.points.length>lineLimit)return false;
 let length=0;
 const chain=lineEdges(r.points,r.closed);
 for(let j=1;j<chain.length;j++){
  const d=lineDistance(chain[j],chain[j-1]);
  if(d<.001)return false;
  length+=d;
 }
 return length<=100000;
}
function makeLine(kind,pts,closed,anchor,prior={}){
 const x=pts.reduce((a,p)=>a+p.x,0)/pts.length,y=pts.reduce((a,p)=>a+p.y,0)/pts.length;
 const turn=prior.turn??0,scale=prior.scale??1,t=turn*Math.PI/180,c=Math.cos(t)/scale,s=Math.sin(t)/scale;
 const points=pts.map(p=>({x:(p.x-x)*c+(p.y-y)*s||0,y:(p.y-y)*c-(p.x-x)*s||0}));
 const size=Math.max(.01,Math.min(512,...points.map(p=>2*Math.hypot(p.x,p.y))));
 const r={kind,x:x-anchor.x||0,y:y-anchor.y||0,turn,scale,size,closed,points};
 return validLine(r)?r:null;
}
