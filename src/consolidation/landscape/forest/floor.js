// forest · floor
import {
  nwGroundHash, nwGroundNoise,
} from "mappo:native";
import {
  nwWoodDistance,
} from "./stands.js";

export const nwWoodBrushes=new Map();

export function nwWoodBrush(ctx,variant,kind){
 const key=kind+variant;
 const prior=nwWoodBrushes.get(key);
 if(prior&&!prior.getContext('2d').isContextLost?.())return prior;
 const n=144;
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):ctx.canvas.ownerDocument.createElement('canvas');
 c.width=c.height=n;
 const g=c.getContext('2d'),buf=g.createImageData(n,n),pixels=buf.data;
 const seed=6717+variant*97;
 const soil=kind==='soil',light=kind==='glade',high=kind==='high';
 const color=light?[227,212,142]:soil?[103,82,48]:high?[67,99,76]:[91,111,57];
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
  const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,d=Math.sqrt(u*u+v*v);
  if(d>=1)continue;
  const a=nwGroundNoise(seed,x*.044,y*.044,16)-.5,b=nwGroundNoise(seed+2,x*.18,y*.18,32)-.5;
  const f=nwGroundHash(seed,x,y)-.5;
  const t=Math.max(0,Math.min(1,(1-d+a*.36+b*.16+f*.09)*(soil?2:1.29)));
  const tint=27*a+17*b+12*f;
  pixels[k]=color[0]+tint;pixels[k+1]=color[1]+tint;pixels[k+2]=color[2]+tint*.75;
  pixels[k+3]=Math.min(1,(1-d)*9)*255*t*t*(3-2*t)*(.89+.20*b+.1*f);
 }
 g.putImageData(buf,0,0);
 if(soil){
  // Tiny glints of leaf litter in the soil stain. Larger plants are
  // editable rows, these marks belong to the ground coverage control.
  for(let j=0;j<32;j++){
   const a=(j%3)*2.094+variant+nwGroundHash(seed,j,2)*.76;
   const r=n*(.255+.156*nwGroundHash(seed,j,3));
   const x=n/2+r*Math.cos(a),y=n/2+r*Math.sin(a);
   g.beginPath();g.ellipse(x,y,1.25+nwGroundHash(seed,j,1),.8,a+j*1.7,0,Math.PI*2);
   g.fillStyle=['#ffcb71','#a05a2a','#d99c40','#583e21'][j%4];g.fill();
  }
 }
 nwWoodBrushes.set(key,c);
 return c;
}

export function nwWoodFloor(ctx,plot,xy,z,w,h,amount){
 if(!amount||!plot.trees.length)return;
 const alpha=ctx.globalAlpha*Math.min(1,amount/100);
 const {trees,gaps,step,high,seed}=plot;
 if(!plot.marks){
  const marks=[];
  for(const t of trees){
   const edge=nwWoodDistance(t,plot.shape.polygons),r=t.radius;
   const bush=t.appearance.key==='shrub';
   const radius=Math.min(edge,Math.max(2.8*r,step*(bush?.84:1.81)));
   if(radius>0)marks.push({tree:t,x:t.x,y:t.y,r,radius,bush,v:(t.priority>>>0)%4});
  }
  plot.marks=marks;
 }
 function dab(kind,v,x,y,r,opacity,squash=1){
  if(r<=0||x+r<0||y+r<0||x-r>w||y-r>h)return;
  ctx.globalAlpha=alpha*opacity;
  ctx.drawImage(nwWoodBrush(ctx,v,kind),x-r,y-r*squash,2*r,2*r*squash);
 }
 const original=ctx.globalAlpha;
 for(const m of plot.marks){
  const {x,y}=xy(m);
  const taper=(plot.weights?.get(m.tree)??0)*amount/100;
  dab(high?'high':'moss',m.v,x,y,m.radius*z*(1-.53*taper),(m.bush?.36:.58)*(1-.62*taper));
 }
 for(const gap of gaps){
  const {x,y}=xy(gap),r=gap.r*z;
  dab('glade',seed&1,x,y,r*1.74,.82,1);
  dab('glade',1,x-r*.69,y-r*.31,r*1.25,.62,.9);
 }
 for(const m of plot.marks)if(!m.bush){
  const {x,y}=xy(m);
  const taper=(plot.weights?.get(m.tree)??0)*amount/100;
  dab('soil',m.v,x,y,Math.min(m.r*1.49,m.radius)*z*(1-taper),.44);
 }
 ctx.globalAlpha=original;
}
