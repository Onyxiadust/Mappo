// shore · profile
import {
  livingBanks,
} from "./survey.js";
import {
  nwGroundSeed,
} from "mappo:native";

export function livingShoreProfile(body,xy,z,width,height,amount,depths){
 const edges=[],pad=13*z+3,kind=body.waterKind??'lake',sea=kind==='ocean',river=kind==='river';
 const shores=livingBanks(body),fen=shores.some(b=>b.wetland),lips=[];
 for(const fall of body.falls??[]){
  const depth=depths?.get(fall.bandId);
  if(depth)for(const p of [fall.lip[0],fall.lip.at(-1)])lips.push({...xy(p),reach:depth*1.4+z*1.8});
 }
 for(const track of shores){
  const {segs,side,salt,island,conditions}=track;
  for(const {p,q,u,v,s,length} of segs){
   const a=xy(p),b=xy(q);
   if(Math.max(a.x,b.x)<-pad||Math.min(a.x,b.x)>width+pad||Math.max(a.y,b.y)<-pad||Math.min(a.y,b.y)>height+pad)continue;
   // Clip the station range on long straight edges before sampling it.
   let lo=0,hi=1;
   for(const [t,d,span] of [[a.x,b.x-a.x,width],[a.y,b.y-a.y,height]]){
    if(!d)continue;
    const m=(-pad-t)/d,n=(span+pad-t)/d;
    lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n));
   }
   if(hi<=lo)continue;
   const count=Math.ceil(length/Math.max(.31,2.5/z)),strip=[];
   const first=Math.floor(count*lo),last=Math.ceil(count*hi);
   for(let i=first;i<=last;i++){
    const t=i/count,dist=t*length,wx=p.x+u*dist,wy=p.y+v*dist;
    const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
    const {bend,exposure,habitat}=conditions(s+dist,{x:wx,y:wy});
    const w=.5+.24*Math.sin(.47*wx+.22*wy+salt)+.19*Math.cos(.64*wy-.29*wx);
    const fine=.11*Math.cos(2.6*wx+2.1*wy)+.065*Math.sin(5.7*wy-3.2*wx+salt);
    const noise=Math.min(1,Math.max(0,w+fine));
    const shelf=Math.min(1,Math.max(0,.68-1.48*bend-.77*exposure));
    const mud=habitat==='wetland';
    let cliff=0;
    for(const p of lips)cliff=Math.max(cliff,1-Math.hypot(x-p.x,y-p.y)/p.reach);
    const spread=(.54+.6*amount)*(1-.68*cliff);
    const dry=sea?(island?3.1:7.6)+2.45*exposure+1.4*(noise-.5):
     river?.63+.74*noise+3.45*shelf: mud?.71+.59*noise: (island?.41:.52)+.98*noise;
    const wet=sea?4.8+1.49*noise:river?1.54+1.36*noise+.7*shelf:mud?1.13+noise:1.73+1.17*noise;
    const foam=Math.max(0,.12+fine*.91+.084*Math.sin(2*wx+wy+salt)+.06*(w-.5));
    strip.push({x,y,r:z*dry*spread,wet:z*wet*spread,noise,foam:z*foam,cliff,
     id:Math.round((s+dist)*256+salt*4096)});
   }
   edges.push({strip,nx:v,ny:u,sign:side});
  }
 }
 return {living:true,edges,sea,river,fen,amount,seed:nwGroundSeed((body.id??'').split(':').at(-1))};
}
