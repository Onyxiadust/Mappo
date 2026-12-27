// habitat · marks
import {
  nwGroundHash, nwGroundSeed, nwRenderBuffer,
} from "mappo:native";
import {
  r19Dyes,
} from "../settlement/brushes.js";

export const r20Marks=new Map();

export function r20Mark(ctx,k,v,radius){
 // Use smaller source tiles for distant marks to avoid aliasing fine
 // outlines and repeatedly downsampling a full-size sprite at map scale.
 const n=radius<14?36:radius<31?72:144;
 const id=k+v+n;
 let tile=r20Marks.get(id);
 if(tile&&!tile.getContext('2d').isContextLost?.())return tile;
 tile=nwRenderBuffer(ctx.canvas.ownerDocument);tile.width=tile.height=n;
 const g=tile.getContext('2d'),tau=2*Math.PI,seed=nwGroundSeed(k+v);
 let i=0;
 const rnd=()=>nwGroundHash(seed,++i,119);
 g.translate(n/2,n/2);g.scale(n/128,n/128);g.lineJoin='round';g.lineCap='round';
 function finish(color,stroke,w=.94){
  if(color){g.fillStyle=color;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 function oval(x,y,a,b,t,c,s=null,w){
  g.beginPath();g.ellipse(x,y,a,b,t,0,tau);finish(c,s,w);
 }
 function grass(x,y,r,wet,flow){
  const dark=wet?'#425628':'#7c702e';
  const colors=wet?['#8d9f34','#b3bb4a','#647f28','#7e9137']:['#ada348','#d4bc56','#9b9637','#c2bc63'];
  oval(x+3,y+3,r*.83,r*.68,.37,'#4e4b2630');
  const a0=rnd()*tau;
  for(let j=0;j<(wet?12:9);j++){
   const a=a0+j*2.4,u=Math.cos(a),w=Math.sin(a),l=r*(1.18-j*.027)*(.72+.34*rnd());
   const q=l*(rnd()-.5)*.58,d=l*(.13+.134*rnd());
   const px=x+l*u,py=y+l*w,bx=x+l*u*.6-q*w,by=y+l*w*.6+q*u;
   g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(bx-1.32*w*d,by+1.32*u*d,px,py);
   g.quadraticCurveTo(bx+w*d,by-u*d,x,y);finish(colors[(j+v)%4],dark,1.12);
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(bx,by,px,py);finish(null,'#f8e688b5',.71);
  }
  if(flow)for(let j=0;j<3;j++){
   const a=a0+j*2.27,u=Math.cos(a),w=Math.sin(a),p=.54*r;
   oval(x+p*u,y+p*w,.245*r,.098*r,a,'#994929','#522f19',.94);
   oval(x+p*u-.56,y+p*w-1,.17*r,.028*r,a,'#dd9041');
  }
 }
 function petals(x,y,r){
  const soft=['#fffad3','#f5bc3a','#fff7e6','#ffe687','#f6f3cf','#d4b8e2'];
  const a=rnd()*tau,ink=soft[Math.floor(rnd()*soft.length)];
  oval(x+1.4,y+1.8,r,r*.87,.18,'#584b286a');
  for(let j=0;j<5;j++){
   const t=a+j*tau/5;
   oval(x+.52*r*Math.cos(t),y+.52*r*Math.sin(t),.59*r,.392*r,t,ink,'#8860259c',.55);
  }
  oval(x,y,r*.357,r*.357,0,'#d68020','#895e1c',.58);
 }
 function leaf(x,y,r,t){
  oval(x+Math.cos(t)*r*.4,y+Math.sin(t)*r*.4,r*.62,r*.24,t,rnd()>.53?'#658135':'#9caa49','#496325',.8);
 }
 function bush(x,y,r){
  const spots=[];
  oval(x+4,y+5,r*.97,r*.84,.4,'#443d2859');
  g.beginPath();
  for(let j=0;j<30;j++){
   const a=j*tau/30,l=r*(.81+.19*rnd());
   g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);
  }
  g.closePath();finish('#60712e','#435628',1.9);
  for(let j=0;j<62;j++){
   const t=rnd()*tau,u=.82*r*Math.sqrt(rnd()),dx=Math.cos(t)*u,dy=Math.sin(t)*u;
   const b=Math.min(1,Math.max(0,.53-(dx+dy)/r*.39+(rnd()-.5)*.52));
   spots.push({dx,dy,b,t});
  }
  for(const {dx,dy,b,t} of spots){
   const a=['#536626','#72842d','#889c3c','#9fb345','#c9ce64'][Math.floor(b*4.99)];
   oval(x+dx,y+dy,r*(.088+.14*rnd()),r*.13,t,a);
  }
 }
 function pebble(x,y,r){
  const pts=[],n=5+(rnd()*3|0),a=rnd();
  for(let j=0;j<n;j++){
   const t=a+j*tau/n,s=r*(.78+.29*rnd());
   pts.push([x+s*Math.cos(t),y+s*.75*Math.sin(t)]);
  }
  const ochre=v===1||v===2;
  oval(x+2,y+2,r*1.04,r*.74,.18,'#5b3a2354');
  g.beginPath();for(const p of pts)g.lineTo(...p);g.closePath();
  finish(ochre?'#bb885c':'#908876','#70583f',.82);
  g.beginPath();for(const [ex,ey] of pts)g.lineTo(x+(ex-x)*.79-.14*r,y+(ey-y)*.76-.19*r);
  g.closePath();finish(ochre?'#f0cb91':'#d5ccb0');
  g.beginPath();g.moveTo(x-r*.72,y-r*.21);g.lineTo(x-r*.13,y-r*.6);g.lineTo(x+r*.36,y-r*.38);
  finish(null,'#ffeac5',.92);
 }
 for(let j=0;j<46;j++){
  const t=rnd()*tau,s=49*Math.sqrt(rnd()),x=s*Math.cos(t),y=s*Math.sin(t);
  oval(x,y,.42+rnd()*1.38,.34+rnd()*.82,t,j%3?'#74633265':'#ffe991af');
 }
 const phase=rnd()*tau;
 for(let j=0;j<5;j++){
  const t=phase+j*2.4,s=j?15+j*4:0,x=s*Math.cos(t),y=s*Math.sin(t);
  if(k==='rushes'||k==='cattails'||k==='tuft'){
   if(j<=v%2+2)grass(x,y,(j?11:25)+rnd()*8,k!=='tuft',k==='cattails'&&j<2);
  }else if(k==='wildflowers'){
   for(let h=0;h<8;h++)leaf(x,y,6+rnd()*8,rnd()*tau);
   petals(x,y,6.4+5*rnd());
   if(j%2===1)petals(x+10,y+7,4+rnd()*2);
  }else if(k==='fern'){
   if(j<3)bush(x,y,j===0?24+rnd()*5:11+rnd()*3);
   else for(let h=0;h<8;h++)leaf(x,y,7+rnd()*8,rnd()*tau);
  }else if(k==='pebbles'||k==='rockfall'){
   pebble(x,y,(j?4:9)+rnd()*5);
   for(let h=0;h<4;h++){
    const a=rnd()*tau,d=10+rnd()*10;
    pebble(x+d*Math.cos(a),y+d*Math.sin(a),1+rnd()*2.6);
   }
  }
 }
 r20Marks.set(id,tile);return tile;
}

export function r20Stain(c,i,j,work={}){
 // The painter finishes each stain synchronously before starting the
 // next. Scratch storage lasts for one pass and never enters the cache.
 const n=96,ox=i*32-8,oy=j*32-8;
 const acc=work.acc??=new Float32Array(n*n*4);
 acc.fill(0);
 const left=work.left??=new Uint8Array(n),end=work.end??=new Uint8Array(n);
 left.fill(n);end.fill(0);
 let touched=false;
 function dab(x,y,w,h,angle,ink,opacity){
  const dx=2*(x-ox)-.5,dy=2*(y-oy)-.5,r=2*w;
  if(opacity<.003)return;
  const l=Math.max(0,Math.ceil(dx-r)),right=Math.min(n-1,Math.floor(dx+r));
  const low=Math.max(0,Math.ceil(dy-r)),high=Math.min(n-1,Math.floor(dy+r));
  const [red,green,blue]=r19Dyes[ink],cos=Math.cos(angle),sin=Math.sin(angle);
  const rx=cos/r,ry=sin/r,sx=-.5*sin/h,sy=.5*cos/h;
  for(let y=low;y<=high;y++){
   if(l<left[y])left[y]=l;
   if(right>=end[y])end[y]=right+1;
   let u=(l-dx)*rx+(y-dy)*ry,v=(l-dx)*sx+(y-dy)*sy,k=(y*n+l)*4;
   for(let x=l;x<=right;x++,u+=rx,v+=sx,k+=4){
    const d=u*u+v*v;
    if(d>=1)continue;
    const grain=nwGroundHash(739,x+64*i,y+64*j)-.5;
    const edge=Math.max(0,Math.min(1,(1-d)*(.99+.24*grain)));
    const a=opacity*edge*edge*(3-2*edge)*(1-.11*d);
    if(a<.002)continue;
    const b=1-a,t=grain*16;
    acc[k]=acc[k]*b+(red+t)*a;acc[k+1]=acc[k+1]*b+(green+t)*a;
    acc[k+2]=acc[k+2]*b+(blue+t)*a;acc[k+3]=acc[k+3]*b+a;
    touched=true;
   }
  }
 }
 function finish(){
  if(!touched)return null;
  let image=work.spare;
  work.spare=null;
  if(!image||image.getContext('2d')?.isContextLost?.()){
   image=nwRenderBuffer(c.canvas.ownerDocument);
   image.width=image.height=n;
  }
  const g=image.getContext('2d'),picture=work.picture??=g.createImageData(n,n),data=picture.data;
  data.fill(0);
  for(let y=0;y<n;y++)for(let k=(y*n+left[y])*4,last=(y*n+end[y])*4;k<last;k+=4)if(acc[k+3]>.002){
   const inv=1/acc[k+3];
   data[k]=acc[k]*inv;data[k+1]=acc[k+1]*inv;data[k+2]=acc[k+2]*inv;data[k+3]=acc[k+3]*255;
  }
  g.putImageData(picture,0,0);
  return image;
 }
 return {dab,finish};
}
