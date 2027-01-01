// highlands · grass
import {
  nwGroundHash, nwRenderBuffer,
} from "mappo:native";

export let highlandTile;

export function highlandGrass(ctx,t,finish,origin,z,coverage){
 if(!t||t.grass<.02||!coverage)return;
 const n=480;
 if(!highlandTile){
  const tile=nwRenderBuffer(ctx.canvas.ownerDocument);
  tile.width=tile.height=n;
  const ink=tile.getContext('2d'),pixels=ink.createImageData(n,n),rgba=pixels.data;
  const sample=(size,salt)=>{
   const corners=new Float32Array(size*size);
   for(let i=0;i<corners.length;i++)corners[i]=nwGroundHash(salt,i,28)*2-1;
   const weights=Array.from({length:n},(_,k)=>{
    const w=k*size/n,j=Math.floor(w),u=w-j;
    return [j,(j+1)%size,u*u*(3-2*u)];
   });
   return (x,y)=>{
    const [i,j,u]=weights[x],[k,l,v]=weights[y],a=k*size,b=l*size;
    return (corners[a+i]*(1-u)+corners[a+j]*u)*(1-v)+(corners[b+i]*(1-u)+corners[b+j]*u)*v;
   };
  };
  const wide=sample(4,394),local=sample(9,897),small=sample(28,663),fibre=sample(96,75);
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
   const grain=nwGroundHash(x,y,455)-.5;
   const grass=.58*wide(x,y)+.34*local(x,y)+.18*small(x,y)+.09*fibre(x,y);
   const light=15*grain+6*small(x,y)+5*fibre(x,y);
   rgba[k]=151+light-grass*26;rgba[k+1]=179+light+grass*12;
   rgba[k+2]=95+light*.61+grass*14;
   rgba[k+3]=Math.max(30,Math.min(246,196+136*grass+grain*24));
  }
  ink.putImageData(pixels,0,0);
  ink.lineWidth=.67;ink.lineCap='round';
  for(let i=0;i<1530;i++){
   const x=nwGroundHash(220,i,3)*n,y=nwGroundHash(220,i,4)*n;
   if(wide(Math.floor(x),Math.floor(y))<-.45)continue;
   const r=.44+nwGroundHash(220,i,5)*.65;
   ink.strokeStyle=i%3?'#63583391':'#fff0a7cb';
   ink.beginPath();ink.moveTo(x-r,y-r);ink.lineTo(x,y);ink.lineTo(x+r*.54,y-r*1.28);ink.stroke();
  }
  highlandTile=tile;
 }
 const pat=ctx.createPattern(highlandTile,'repeat');
 if(!pat)return;
 const scale=z*.21;
 pat.setTransform({a:scale,b:0,c:0,d:scale,e:origin.x,f:origin.y});
 ctx.save();
 ctx.globalAlpha*=Math.min(1,coverage/100)*t.grass*(finish.texture==='sandstone'?.58:finish.texture==='highlands'?1:.97);
 ctx.fillStyle=pat;ctx.fill();
 ctx.restore();
}
