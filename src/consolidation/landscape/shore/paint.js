// shore · paint
import {
  nwGroundHash,
} from "mappo:native";

export function paintLivingShore(ctx,profile,side,z,bank,color,band){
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

export function paintShore(ctx,profile,side,z,bank,color){
 if(!bank)return;
 const {lake,edges}=profile;
 const tint=(delta)=>color.map(v=>Math.max(0,Math.min(255,v+delta)));
 function band(rgb,opacity,radius){
  ctx.beginPath();
  for(const {strip,nx,ny} of edges){
   const p=strip[0],r=radius(p);
   ctx.moveTo(p.x-nx*r,p.y-ny*r);
   for(let i=1;i<strip.length;i++){
    const pt=strip[i],s=radius(pt);
    ctx.lineTo(pt.x-nx*s,pt.y-ny*s);
   }
   for(let i=strip.length-1;i>=0;i--){
    const pt=strip[i],s=radius(pt);
    ctx.lineTo(pt.x+nx*s,pt.y+ny*s);
   }
   ctx.closePath();
   if(r>0){ctx.moveTo(p.x+r,p.y);ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.closePath()}
  }
  ctx.fillStyle='rgba('+rgb.join(',')+','+Math.min(1,bank*opacity)+')';ctx.fill('nonzero');
 }
 if(profile.living)return paintLivingShore(ctx,profile,side,z,bank,color,band);
 if(side==='land'){
  band(tint(-32),.26,p=>p.r);
  band(tint(27),.51,p=>p.r*.78);
  band(tint(51),.37,p=>p.r*.42);
  band(tint(-72),.52,p=>Math.min(p.r,.08*z+.34)+p.rock*z*.13);
 }else{
  band([147,216,187],.24,p=>Math.min(3*z,p.r*1.95));
  band([176,224,193],.27,p=>p.r*1.24);
  band([43,104,106],.37,p=>p.r*(.24+p.rock*.6));
  band([237,250,213],lake ? .74 : .54,p=>Math.max(0,p.spread-.32)*Math.min(3.5,z*.42)*(1-p.rock));
 }
}
