// Each 32 m patch owns its marks, including an 8 m overscan. No overlap
// is resampled. A pan reuses patches, including those in the Studio worker.
// Store only pigment at low resolution. Sharp marks still render at zoom.
function r20Stain(c,i,j){
 const n=96,acc=new Float32Array(n*n*4),ox=i*32-8,oy=j*32-8;
 let touched=false;
 function dab(x,y,w,h,angle,ink,opacity){
  const dx=2*(x-ox)-.5,dy=2*(y-oy)-.5,r=2*w;
  if(opacity<.003)return;
  const l=Math.max(0,Math.ceil(dx-r)),right=Math.min(n-1,Math.floor(dx+r));
  const low=Math.max(0,Math.ceil(dy-r)),high=Math.min(n-1,Math.floor(dy+r));
  const [red,green,blue]=r19Dyes[ink],cos=Math.cos(angle),sin=Math.sin(angle);
  const rx=cos/r,ry=sin/r,sx=-.5*sin/h,sy=.5*cos/h;
  for(let y=low;y<=high;y++){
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
  const image=nwRenderBuffer(c.canvas.ownerDocument);
  image.width=image.height=n;
  const g=image.getContext('2d'),picture=g.createImageData(n,n),data=picture.data;
  for(let k=0;k<acc.length;k+=4)if(acc[k+3]>.002){
   const inv=1/acc[k+3];
   data[k]=acc[k]*inv;data[k+1]=acc[k+1]*inv;data[k+2]=acc[k+2]*inv;data[k+3]=acc[k+3]*255;
  }
  g.putImageData(picture,0,0);
  return image;
 }
 return {dab,finish};
}
