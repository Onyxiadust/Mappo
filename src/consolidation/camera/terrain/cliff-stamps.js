// terrain · cliff stamps
import {
  nwRenderBuffer,
} from "mappo:native";

export const nwCliffStores=new WeakMap();

export function nwCliffStamp(ctx,id,points,toes,dx,drop,zoom,left,top,right,bottom,halo){
 const store=nwCliffStores.get(ctx);
 if(!store||!store.active||!(drop>0)||ctx.globalCompositeOperation!=='source-over'||
    (ctx.filter&&ctx.filter!=='none')||ctx.shadowBlur||ctx.shadowOffsetX||ctx.shadowOffsetY||
    ctx.getLineDash?.().length)return false;
 const {a,b,c,d,e,f}=ctx.getTransform();
 if(!(a>0&&d>0)||b||c||e||f||!Number.isFinite(a+d))return false;
 const W=ctx.canvas.width,H=ctx.canvas.height;
 // RV4-09. Bound the actual projected stroke, rather than padding the
 // unprojected rim for a possible road cut. Canvas shadow blur and
 // offsets use backing pixels. Include the source stroke and its blur.
 const shiftX=toes?0:dx*a,shiftY=toes?0:drop*d;
 const pad=Math.ceil(.21*drop*Math.max(a,d)+2*.44*drop+
  Math.max(Math.abs(dx*.28),drop*.22)+5);
 // Only the visible rim contributes to the contact shadow. Include
 // the existing pan gutter, blur halo and projected road openings.
 let l=Infinity,t=Infinity,r=-Infinity,u=-Infinity;
 // Compare the actual projected outline, including road openings. Tolerance
 // only absorbs arithmetic noise from an integral backing-pixel translation.
 const path=toes?toes.flat():points;
 for(let i=0;i<path.length;i++){
  const p=path[i],q=path[(i+1)%path.length];
  const x0=Math.floor(Math.min(p.x,q.x)*a+shiftX)-pad,x1=Math.ceil(Math.max(p.x,q.x)*a+shiftX)+pad;
  const y0=Math.floor(Math.min(p.y,q.y)*d+shiftY)-pad,y1=Math.ceil(Math.max(p.y,q.y)*d+shiftY)+pad;
  if(x1< -128||x0>W+128||y1< -96||y0>H+96)continue;
  l=Math.min(l,x0);t=Math.min(t,y0);r=Math.max(r,x1);u=Math.max(u,y1);
 }
 if(l===Infinity)return true;
 const alpha=ctx.globalAlpha;
 let item=store.items.get(id);
 const tx=item?Math.round((left-item.left)*a):0,ty=item?Math.round((top-item.top)*d):0;
 // The visible canvas and padded art can share a store. Their backing
 // sizes affect raster rounding even at a whole-pixel displacement.
 const hit=item&&item.W===W&&item.H===H&&item.a===a&&item.d===d&&item.zoom===zoom&&item.alpha===alpha&&
  Math.abs(item.drop-drop)<1e-8&&item.cut===!!toes&&item.path.length===path.length&&
  item.x+tx<=Math.max(l,0)&&item.y+ty<=Math.max(t,0)&&
  item.x+tx+item.w>=Math.min(r,W)&&item.y+ty+item.h>=Math.min(u,H)&&
  path.every((p,i)=>Math.abs((p.x-item.path[i].x)*a-tx)<1e-7&&
                    Math.abs((p.y-item.path[i].y)*d-ty)<1e-7)&&
  !item.target.isContextLost?.();
 let x,y;
 if(hit){
  x=item.x+tx;y=item.y+ty;
 }else{
  if(store.refill===0)return false;
  if(item){store.items.delete(id);store.pixels-=item.w*item.h}
  x=Math.max(-128,l);y=Math.max(-96,t);
  const w=Math.min(W+128,r)-x,h=Math.min(H+96,u)-y;
  if(w<=0||h<=0||w>8192||h>8192||store.pixels+w*h>6000000||store.items.size>=96)return false;
  if(store.refill===1)store.refill=0;
  // For a worker replay the fresh stamp must have the exact same local
  // drawing commands and extent. Keep the normal allocation and refill
  // limits even on a hit. A partially exposed rim must be painted again.
  const old=store.previous?.get(id);
  const reuse=old&&old.W===W&&old.H===H&&old.w===w&&old.h===h&&
   old.a===a&&old.d===d&&old.zoom===zoom&&old.alpha===alpha&&
   old.cut===!!toes&&old.drop===drop&&old.path.length===path.length&&
   path.every((p,i)=>p.x*a-x===old.path[i].x*a-old.x&&p.y*d-y===old.path[i].y*d-old.y)&&
   !old.target.isContextLost?.();
  store.previous?.delete(id);
  if(reuse){
   item={...old,path,left,top,x,y};
  }else{
   const surface=(!store.borrowed&&item?.surface)||nwRenderBuffer(ctx.canvas.ownerDocument);
   // Avoid an oversized intermediate allocation on a tall-to-wide resize.
   if(w*surface.height>6000000)surface.height=1;
   surface.width=w;surface.height=h;
   const target=surface.getContext('2d');
   if(!target||target.isContextLost?.())return false;
   target.setTransform(a,0,0,d,-x,-y);
   target.lineJoin='round';target.globalAlpha=alpha;
   if(!toes)target.translate(dx,drop);
   target.beginPath();target.moveTo(path[0].x,path[0].y);
   for(let i=1;i<path.length;i++)target.lineTo(path[i].x,path[i].y);
   target.closePath();
   target.strokeStyle='rgba(37,28,24,.24)';target.lineWidth=drop*.42;
   target.shadowColor='rgba(29,24,19,.6)';target.shadowBlur=drop*.44;
   target.shadowOffsetX=dx*.28;target.shadowOffsetY=drop*.22;target.stroke();
   item={surface,target,W,H,a,d,zoom,alpha,drop,cut:!!toes,path,left,top,x,y,w,h};
  }
  store.items.set(id,item);store.pixels+=w*h;
 }
 item.used=store.frame;
 ctx.save();ctx.resetTransform();ctx.globalAlpha=1;
 ctx.drawImage(item.surface,x,y);ctx.restore();
 return true;
}
