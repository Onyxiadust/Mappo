// Relief only. Store world crossings with the per-plan road survey. A finish
// preview or zoom change can then redraw the shoulders without another survey.
import {nwEstateDistance,nwPaletteRenderBounds} from 'mappo:native';
import {r17Contains} from './survey.js';

export function r17Banks(ctx,roads,terraces,paths,network,view,xy,offscreen,get,styled){
 const z=view.camera.zoom;
 if(!ctx.createLinearGradient)return null;
 const cache=network.bankCuts??=new Map(),visible=[];
 let rims,decks;
 function edges(){
  const list=[];
  for(const band of terraces){
   const rise=Math.abs(band.riseMm)/1000;
   if(!rise)continue;
   for(const polygon of band.polygons)for(const ring of [polygon.outer,...polygon.holes]){
    const box=nwPaletteRenderBounds(ring);
    list.push({ring,box,rise,sign:Math.sign(band.riseMm)*(ring===polygon.outer?1:-1),
     slope:(band.slopePercent??100)/100});
   }
  }
  return list;
 }
 function crossings(road){
  const hits=[],half=road.width*.5;
  rims??=edges();
  const box=nwPaletteRenderBounds(road.points);
  let distance=0;
  for(let i=1;i<road.points.length;i++){
   const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
   if(!L)continue;
   const ux=dx/L,uy=dy/L;
   for(const {ring,box:r,rise,sign,slope} of rims){
    if(box.x1<r.x0||box.x0>r.x1||box.y1<r.y0||box.y0>r.y1)continue;
    for(let j=0,k=ring.length-1;j<ring.length;k=j++){
     const p=ring[k],q=ring[j],ex=q.x-p.x,ey=q.y-p.y;
     const det=ux*ey-uy*ex;
     // A grazing contact must not turn into a long bank along the rim.
     if(Math.abs(det)<1e-7||Math.abs(det)<.16*Math.hypot(ex,ey))continue;
     const rx=p.x-a.x,ry=p.y-a.y,t=(rx*ey-ry*ex)/det,h=(rx*uy-ry*ux)/det;
     if(t<0||t>L||h<0||h>1)continue;
     const x=a.x+ux*t,y=a.y+uy*t;
     const before=r17Contains({x:x-ux*.002,y:y-uy*.002},ring);
     const after=r17Contains({x:x+ux*.002,y:y+uy*.002},ring);
     if(before===after||hits.some(c=>Math.hypot(c.x-x,c.y-y)<.02))continue;
     decks??=paths.filter(p=>p.kind==='bridgeSpan');
     if(decks.some(d=>d.points.some((pt,n)=>n&&nwEstateDistance({x,y},d.points[n-1],pt)<half+d.width*.5)))continue;
     const dir=(after?1:-1)*sign;
     hits.push({x,y,ring,j,u:ux*dir,v:uy*dir,rise,slope,station:distance+t,
      skew:-(ux*ex+uy*ey)/det,low:dir===1?t:L-t,high:dir===1?L-t:t});
    }
   }
   distance+=L;
  }
  return hits;
 }
 // Local x goes uphill, local y points out of the road. Each shoulder meets
 // its own intersection with the rim, even on a diagonal approach.
 function bank(radius,cut,side,stone,strength){
  const {skew,low,high,u,v}=cut;
  // A rim vertex can be between the road centre and the grassy lip.
  // Follow that bend instead of extending the centre edge past its end.
  function rim(w){
   const {ring,j,x,y}=cut;
   const lateral=p=>((p.x-x)*v-(p.y-y)*u)*z*side;
   let index=j;
   const step=lateral(ring[j])>=0?1:-1;
   if(step<0)index=(index+ring.length-1)%ring.length;
   let d=0,t=0;
   for(let n=0;n<ring.length;n++){
    const p=ring[index],current=lateral(p),along=((p.x-x)*u+(p.y-y)*v)*z;
    if(current>=w)return t+(along-t)*(w-d)/(current-d);
    if(current<d-.001)break;
    d=current;t=along;index=(index+step+ring.length)%ring.length;
   }
   return t+(w-d)*skew*side;
  }
  const offset=rim(radius);
  // A low, rounded shoulder fades back into the terrain. Keep its depth
  // within one eighth of the road width, even on the steepest approach.
  const start=Math.min(radius*2.25,(low*z+offset)*.95),end=Math.min(radius*1.18,(high*z-offset)*.95);
  if(start<1||end<1)return;
  const wide=Math.min(radius*(.09+.16*strength),.43*Math.min(start,end),radius/(1+Math.abs(skew)));
  if(wide<.6)return;
  const sun=side*(u+.65*v)>0;
  ctx.save();
  ctx.translate(offset,side*(radius-.35));ctx.scale(1,side);
  const crown=Math.max(-start*.5,Math.min(end*.5,rim(radius+wide)-offset));
  ctx.beginPath();ctx.moveTo(-start,0);
  ctx.bezierCurveTo(-start*.64,0,crown-(start+crown)*.38,wide,crown,wide);
  ctx.bezierCurveTo(crown+(end-crown)*.42,wide,end*.63,0,end,0);
  const shade=ctx.createLinearGradient(0,0,0,wide);
  const colors=stone?['#53493999','#988569b3','#d6c6a899']:
   sun?['#88623d70','#b594604d','#c9b57900']:['#5d442d96','#906c4659','#b1925700'];
  shade.addColorStop(0,colors[0]);shade.addColorStop(.48,colors[1]);shade.addColorStop(1,colors[2]);
  ctx.fillStyle=shade;ctx.fill();
  // At close zoom just one course hints at masonry along the road.
  if(stone&&wide>2){
   ctx.lineWidth=Math.min(1.25,wide*.17);ctx.strokeStyle='#fff2cb75';ctx.stroke();
   ctx.clip();ctx.beginPath();
   const block=Math.max(4,z*.88);
   for(let x=crown;x<end;x+=block){ctx.moveTo(x,0);ctx.lineTo(x,wide)}
   for(let x=crown-block;x> -start;x-=block){ctx.moveTo(x,0);ctx.lineTo(x,wide)}
   ctx.lineWidth=Math.min(1,wide*.14);ctx.strokeStyle='#41392e66';ctx.stroke();
  }
  ctx.restore();
 }
 function place(hit){
  const p=xy(hit);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-Math.atan2(hit.v,hit.u));
 }
 for(const road of roads){
  const radius=road.width*z*.5;
  if(radius<1.4||offscreen(road.points,road.width*2.5))continue;
  let hits=cache.get(road.id);
  if(!hits){hits=crossings(road);cache.set(road.id,hits)}
  for(const hit of hits){
   const pt=xy(hit),pad=radius*5;
   if(pt.x< -pad||pt.y< -pad||pt.x>view.width+pad||pt.y>view.height+pad)continue;
   const grade=road.grade??0;
   const strength=Math.min(1,Math.sqrt(hit.rise/4)*(.5+.5*hit.slope)*(.55+grade/32));
   let stone=false;
   if(grade>=12&&road.incline==='ramp'&&!styled(road,'road')){
    const choice=get(road.id)?.surface??'auto';
    const survey=network.survey(road);
    const finish=choice==='auto'?(survey.inside(hit.station)?survey.urban:survey.rural):choice;
    stone=finish==='dressed'||finish==='cobbles'||finish==='classic';
   }
   place(hit);
   ctx.globalAlpha*=Math.min(1,strength*2,Math.max(0,radius-1));
   bank(radius,hit,1,stone,strength);bank(radius,hit,-1,stone,strength);
   ctx.restore();
   visible.push({hit,radius,strength});
  }
 }
 // A short cool toe and a warm crest sit over the existing pavement pattern.
 return ()=>{
  for(const {hit,radius,strength} of visible){
   const run=Math.min(radius*2.55,hit.low*z,hit.high*z);
   if(run<1)continue;
   place(hit);ctx.globalAlpha*=strength;
   const g=ctx.createLinearGradient(-run,0,run,0);
   g.addColorStop(0,'#38251000');g.addColorStop(.26,'#473b2c1e');g.addColorStop(.52,'#55361d00');
   g.addColorStop(.8,'#fff1cf2a');g.addColorStop(1,'#fff1be00');
   ctx.fillStyle=g;ctx.fillRect(-run,-radius,run*2,radius*2);
   ctx.restore();
  }
 };
}
