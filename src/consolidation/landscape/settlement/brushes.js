// settlement · brushes
import {
  nwGroundHash, nwGroundNoise, nwRenderBuffer,
} from "mappo:native";

export const r19Dyes={moss:[109,137,59],marsh:[88,119,69],fen:[86,98,62],reedy:[154,165,68],stony:[199,170,113],gravel:[159,141,103],wild:[159,181,79],hay:[208,191,101],edge:[120,151,70],grass:[148,165,76],lawn:[139,159,70],stubble:[179,177,95],dust:[202,157,97],soil:[170,121,75],clay:[192,152,97],loam:[146,103,65],ash:[87,74,64],yard:[157,128,99],sand:[224,191,130],walk:[215,179,126],lime:[222,202,163]};

export let r19Mask;

export const r19Brushes=new Map();

export function r19Brush(c,ink){
 let image=r19Brushes.get(ink);if(image)return image;
 const n=144;
 if(!r19Mask){
  r19Mask=new Float32Array(n*n*2);
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++){
   const u=(x+.5)/n,v=(y+.5)/n,dx=u*2-1,dy=v*2-1;
   const noise=t=>nwGroundNoise(971*t,u*t,v*t,t)-.5;
   const p=noise(5),q=noise(12),r=noise(30),s=nwGroundHash(639,x,y)-.5;
   const a=Math.sqrt(dx*dx+dy*dy);
   const edge=a+.17*p+.1*q+.06*r+.046*s;
   r19Mask[k++]=smooth((1-a)*11)*smooth((.99-edge)*1.96)*(1-.15*Math.abs(q+r+s));
   r19Mask[k++]=22*p+15*q+12*r+22*s;
  }
 }
 image=nwRenderBuffer(c.canvas.ownerDocument);image.width=image.height=n;
 const ctx=image.getContext('2d'),pic=ctx.createImageData(n,n),a=pic.data,[r,g,b]=r19Dyes[ink];
 for(let i=0,k=0;i<a.length;i+=4){
  const opacity=r19Mask[k++],t=r19Mask[k++];
  a[i]=r+t;a[i+1]=g+t;a[i+2]=b+.85*t;a[i+3]=opacity*255;
 }
 ctx.putImageData(pic,0,0);r19Brushes.set(ink,image);
 return image;
}

export function r19Pens(c,{camera,width,height}){
 const z=camera.zoom,cx=camera.x,cy=camera.y,w=width/2/z,h=height/2/z;
 const x0=cx-w,x1=cx+w,y0=cy-h,y1=cy+h;
 const visible=(b,r=0)=>b.x1>=x0-r&&b.x0<=x1+r&&b.y1>=y0-r&&b.y0<=y1+r;
 const near=(x,y,r)=>x>=x0-r&&x<=x1+r&&y>=y0-r&&y<=y1+r;
 const fade=c.globalAlpha;
 function mark(x,y,w,h,angle,ink,strength){
  if(w*z<.4||h*z<.4||!near(x,y,w+h)||strength<.003)return;
  c.save();c.translate(x,y);c.rotate(angle);
  c.globalAlpha=fade*Math.min(1,strength);
  c.drawImage(r19Brush(c,ink),-w,-h,2*w,2*h);
  c.restore();
 }
 // A scattering of light and dark flecks. Gravel gets a lit upper edge,
 // blades grow in small fans and straw is broken into crossing slivers.
 function grains(x,y,angle,w,h,seed,kind,count,strength){
  if(z<2.4||strength<.004||!near(x,y,w+h+.5))return;
  const rand=(i,s)=>nwGroundHash(seed,i,s);
  const straw=kind==='straw',grass=kind==='grass',lime=kind==='lime',coal=kind==='coal';
  const colors=grass?['#637635','#7b8a39','#c9c36b']:straw?['#ffe293','#c78f44','#f9cb67']:
   coal?['#524743','#765f4d','#968476']:lime?['#fff1d1','#a38c6d','#e9d7b9']:['#996a41','#f4d497','#b28656'];
  c.save();c.translate(x,y);c.rotate(angle);
  c.globalAlpha=fade*Math.min(1,strength)*Math.min(1,(z-2.4)/6);
  const n=Math.round(count*Math.min(1,z/8));
  for(let i=0;i<n;i++){
   const a=rand(i,3)*6.283,r=Math.sqrt(rand(i,4)),px=w*r*Math.cos(a),py=h*r*Math.sin(a);
   const size=(.018+.054*rand(i,5))*(coal?1.32:1);
   const t=rand(i,6)*6.283,u=Math.cos(t),v=Math.sin(t);
   c.fillStyle=colors[i%3];
   if(kind==='bloom'){
    c.fillStyle=i%3?'#ffe493':'#fffbda';c.beginPath();
    for(let j=0;j<4;j++){
     const g=t+1.571*j,ex=px+.044*Math.cos(g),ey=py+.044*Math.sin(g);
     c.moveTo(ex+.044,ey);c.arc(ex,ey,.041,0,6.284);
    }
    c.fill();c.fillStyle='#c88933';c.beginPath();c.arc(px,py,.032,0,6.284);c.fill();
   }else if(straw){
    const l=size*1.85,d=.012+.011*rand(i,8);
    c.beginPath();c.moveTo(px-u*l,py-v*l);c.lineTo(px+u*l,py+v*l);
    c.lineTo(px+u*l*.81-v*d*2,py+v*l*.81+u*d*2);c.lineTo(px-u*l-v*d,py-v*l+u*d);c.fill();
   }else if(grass){
    const k=size*2.75;
    c.beginPath();
    for(let j=-1;j<=1;j++){
     const sx=j*.84*k,sy=(j===0?1:.69)*k;
     c.moveTo(px,py);c.lineTo(px+sx*u-sy*v,py+sx*v+sy*u);
     c.lineTo(px+sx*.21-sy*v*.4+.25*k*u,py+sy*u*.41+.26*k*v);
    }
    c.fill();
   }else{
    c.beginPath();c.ellipse(px,py,size*1.28,size*.83,t,0,Math.PI*2);c.fill();
    if((coal||lime)&&z>8&&i%3!==1){
     c.fillStyle=coal?'#d2b5907a':'#fff8dbb5';c.beginPath();
     c.ellipse(px-size*.23,py+size*.25,size*.79,size*.35,t,0,Math.PI*2);c.fill();
    }
   }
  }
  c.restore();
 }
 function enter(){
  c.save();c.translate(width/2,height/2);c.scale(z,-z);c.translate(-cx,-cy);
 }
 return {ctx:c,mark,grains,visible,near,z,enter,x0,x1,y0,y1};
}
