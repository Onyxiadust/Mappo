// RDA-16. Sample in metres so bands and shell-sized grain stay fixed to
// the world as the camera moves. Reuse the water masks for both sides.
function livingShoreProfile(body,xy,z,width,height,amount,depths){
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
function paintLivingShore(ctx,profile,side,z,bank,color,band){
 const {edges,sea,river,fen,amount,seed}=profile;
 // Use the authored bank colour as the reference for all land tones.
 const tone=rgb=>rgb.map((v,i)=>Math.max(0,Math.min(255,v+color[i]-[177,157,111][i])));
 if(side==='land'){
  const sand=sea?[239,217,175]:fen?[129,115,78]:river?[213,185,140]:[193,161,111];
  band(tone(sand),.34,p=>p.r*1.03);
  band(tone(sand),.63,p=>p.r);
  band(tone(sea?[243,223,185]:fen?[104,89,66]:[234,205,158]),.57,p=>p.r*.89);
  band(tone(sea?[199,168,123]:fen?[94,77,61]:[168,133,91]),sea?.48:.38,p=>p.r*(sea?.24:.43));
  band(tone(sea?[177,143,94]:[100,73,53]),sea?.31:.43,p=>sea?p.r*(.085+.065*p.noise):Math.min(p.r,.12*z+.36)+p.cliff*z*.14);
 }else{
  band(fen?[122,159,129]:[133,215,194],fen?.31:.35,p=>p.wet);
  band(fen?[145,160,126]:[162,228,204],.36,p=>p.wet*(.53+p.noise*.09));
  if(sea){
   band([215,241,211],.37,p=>p.wet*.19);
   band([250,255,246],.79,p=>p.foam);
  }else{
   band(fen?[71,81,64]:[37,96,99],fen?.52:.32,p=>p.wet*(fen?.36:.11)+p.cliff*z*.19);
   if(!fen)band([233,248,214],.58,p=>Math.max(0,p.noise-.31)*Math.min(3.7,z*.29)*(1-p.cliff));
  }
 }
 // Specks on exposed sand or gravel and broken foam just outside the
 // swash. No per-particle records, hit targets or frame-dependent noise.
 if(z<4||side==='water'&&!sea)return;
 const foam=side==='water';
 for(let pass=0;pass<2;pass++){
  ctx.beginPath();
  for(const {strip,nx,ny,sign} of edges)for(let i=0;i<strip.length-1;i++){
   const p=strip[i],q=strip[i+1],budget=foam?3:sea?5:river?2:1;
   for(let j=0;j<budget;j++){
    const rnd=k=>nwGroundHash(seed,p.id,j*9+k+pass*128);
    if(rnd(0)>amount)continue;
    const t=rnd(1),offset=sign*(foam?-(p.foam+z*rnd(2)**2*.36):p.r*rnd(2));
    const x=p.x+t*(q.x-p.x)+nx*offset,y=p.y+t*(q.y-p.y)+ny*offset;
    const r=z*(foam?.019+.069*rnd(3):.012+.037*rnd(3));
    ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
   }
  }
  const rgb=foam?[254,255,251]:tone(pass?[255,248,209]:[104,78,48]);
  ctx.fillStyle='rgba('+rgb.join(',')+','+Math.min(1,bank*(foam?(pass?.44:.74):.33))+')';ctx.fill();
 }
}
