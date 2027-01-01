// roads · kerbs
import {
  lineDistance, lineLerp,
} from "../../decorations/geometry/lines.js";
import {
  nwEstateDistance, nwGroundHash, xy,
} from "mappo:native";
import {
  r17Default,
} from "./finishes.js";

export function r17Entrances(plan){
 const grid=new Map(),cell=x=>Math.floor(x/12);
 for(const path of plan.paths){
  if(!path.points?.length)continue;
  const margin=(path.width||1.4)/2+.66;
  for(let i=1;i<path.points.length;i++){
   const a=path.points[i-1],b=path.points[i];
   const count=Math.max(1,Math.ceil(lineDistance(a,b)/12));
   for(let n=0;n<count;n++){
    const l=lineLerp(a,b,n/count),r=lineLerp(a,b,(n+1)/count);
    for(let x=cell(Math.min(l.x,r.x)-margin);x<=cell(Math.max(l.x,r.x)+margin);x++)
     for(let y=cell(Math.min(l.y,r.y)-margin);y<=cell(Math.max(l.y,r.y)+margin);y++){
      const k=x+','+y;
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push({a:l,b:r,margin});
     }
   }
  }
 }
 return p=>grid.get(cell(p.x)+','+cell(p.y))?.some(s=>nwEstateDistance(p,s.a,s.b)<s.margin);
}

export function r17Curb(c,plan,network,q,f,sign,half,salt,view,weight,t0,t1){
 const z=view.camera.zoom;
 if(!q.spans.length||f.length<.75||z<2.8)return;
 network.entrance??=r17Entrances(plan);
 const count=Math.max(1,Math.round(f.length/1.16)),span=f.length/count;
 const ux=Math.cos(f.angle),uy=Math.sin(f.angle);
 const first=Math.max(0,Math.floor(t0/span)),last=Math.min(count,Math.ceil(t1/span));
 for(let i=first;i<last;i++){
  const d=(i+.5)*span,s=f.distance+d;
  const town=q.spans.find(t=>t.a<=s&&s<=t.b);
  if(!town||s<Math.max(q.startJoin,half)+.78||q.length-s<Math.max(q.endJoin,half)+.78)continue;
  const blend=Math.min(1,(s-town.a)/5,(town.b-s)/5);
  const scatter=nwGroundHash(salt,Math.round(s*5),sign);
  if(blend<.18||scatter>blend+.16)continue;
  const offset=sign*(half+.155);
  const p={x:f.a.x+d*ux+uy*offset,y:f.a.y+d*uy-ux*offset};
  if(network.entrance(p))continue;
  const pt=xy(p,view),width=(span-.042)*z,height=(.288+.039*scatter)*z;
  c.save();
  c.translate(pt.x,pt.y);c.rotate(-f.angle);
  c.globalAlpha*=weight*Math.min(1,.32+blend)*Math.min(1,(z-2.8)/2.3);
  c.fillStyle='#6a4a36b3';c.fillRect(-width/2,-height/2,width,height+.045*z);
  c.fillStyle=scatter<.28?'#c5b192':scatter<.64?'#dac4a0':'#cdbb9e';
  c.fillRect(-width/2+.022*z,-height/2+.03*z,width-.044*z,height-.06*z);
  c.fillStyle='#ffedcbad';c.fillRect(-width/2+.035*z,-height/2+.03*z,width-.07*z,.045*z);
  c.restore();
 }
}

export function r17Edges(c,plan,network,view,amount,get){
 const z=view.camera.zoom;
 if(z<1.5||!plan.roads.length)return;
 const extent=(p,q,r)=>Math.min(p.x,q.x)<view.width+r&&Math.min(p.y,q.y)<view.height+r&&Math.max(p.x,q.x)>-r&&Math.max(p.y,q.y)>-r;
 const weight=amount/100;
 c.save();
 try{
  c.lineCap='round';c.lineJoin='round';
  for(const road of plan.roads){
   if(road.incline||road.footpath||road.width*z<4)continue;
   const pts=road.points,half=road.width/2,pad=z*(half+4);
   if(!pts.some((p,i)=>i&&extent(xy(pts[i-1],view),xy(p,view),pad)))continue;
   const q=network.survey(road);
   const material=get(road.id)??r17Default;
   const salt=Number(road.id.split(':').at(-1))|0;
   for(const [j,f] of q.frame.entries()){
    const p=xy(f.a,view),b=xy(f.b,view);
    if(!extent(p,b,pad))continue;
    const dx=Math.cos(f.angle),dy=-Math.sin(f.angle);
    // Match both sides of a bend at its bisector so translucent
    // shoulders meet without a dark rectangular overlap.
    const miter=angle=>Math.max(-.7,Math.min(.7,Math.tan(angle/2)));
    const head=j?miter(f.angle-q.frame[j-1].angle):0;
    const tail=j+1<q.frame.length?miter(f.angle-q.frame[j+1].angle):0;
    let t0=0,t1=f.length;
    for(const [v,vel,limit] of [[p.x,z*dx,view.width],[p.y,z*dy,view.height]]){
     if(Math.abs(vel)<1e-8)continue;
     const s=(-pad-v)/vel,e=(limit+pad-v)/vel;
     t0=Math.max(t0,Math.min(s,e));t1=Math.min(t1,Math.max(s,e));
    }
    if(t0>=t1)continue;
    const spacing=f.length/Math.max(1,Math.ceil(f.length/Math.max(.37,3/z)));
    const start=Math.floor(t0/spacing),end=Math.ceil(t1/spacing);
    for(const sign of [-1,1]){
     const points=[];
     const phase=(salt%71)*.3+sign*1.98;
     for(let i=start;i<=end;i++){
      const d=i*spacing,s=f.distance+d;
      let urban=0;
      for(const seg of q.spans)urban=Math.max(urban,Math.max(0,Math.min(1,Math.min(s-seg.a,seg.b-s)/5+.52)));
      const a=.48+.25*Math.sin(phase+s*.29)+.19*Math.cos(phase+s*.86)+.07*Math.sin(phase+s*2.7);
      const scatter=nwGroundHash(salt,Math.round(s*6),sign);
      const span=(.32+1.38*a+.25*scatter)*(1-.75*urban)*(.77+.34*weight);
      const outside=sign*(half+span)*z;
      const bend=(i===0?head:i===Math.round(f.length/spacing)?tail:0);
      const run=d*z-bend*outside;
      points.push({x:p.x+run*dx-outside*dy,y:p.y+run*dy+outside*dx,d,bend,span,s,urban,scatter});
     }
     if(points.length<2)continue;
     for(const [ratio,opacity] of [[1,.22],[.78,.31],[.47,.27]]){
      c.beginPath();
      for(const {x,y,span,bend} of points){
       const h=(1-ratio)*sign*span*z;
       c.lineTo(x+(dy+dx*bend)*h,y+(-dx+dy*bend)*h);
      }
      for(const v of [points.at(-1),points[0]]){
       const off=sign*(half-.12)*z;
       const run=v.d*z-v.bend*off;
       c.lineTo(p.x+dx*run-dy*off,p.y+dy*run+dx*off);
      }
      c.closePath();c.fillStyle='rgba(230,198,144,'+opacity*weight+')';c.fill();
     }
     if(material.surface==='auto'||material.surface==='cobbles'||material.surface==='dressed')r17Curb(c,plan,network,q,f,sign,half,salt,view,weight,t0,t1);
     if(z<5)continue;
     for(const v of points){
      if(v.scatter<.65||v.urban>.5)continue;
      const k=sign*v.scatter*11.8;
      const r=z*(.018+.045*v.scatter);
      c.beginPath();c.arc(v.x+dy*sign*z*v.span*.38,v.y-dx*sign*z*v.span*.38,r,0,Math.PI*2);
      c.fillStyle='rgba(137,102,63,'+(.18+.11*Math.cos(k))*weight+')';c.fill();
     }
    }
   }
  }
 }finally{c.restore()}
}
