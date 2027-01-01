// water · preview-water.js
import {
  NW_WATER_COLORS, NW_WATER_CONTEXTS, nwAppearanceRGB, nwGroundSeed, nwWaterPixel,
} from "mappo:native";
import {
  worldShoulder,
} from "./shoulders.js";

export function shoreProfile(body,xy,z,seed,width,height,depths){
 const lake=body.waterKind==='lake',edges=[];
 const lips=[];
 for(const fall of body.falls??[]){
  const depth=depths.get(fall.bandId);
  if(!depth)continue;
  for(const p of [fall.lip[0],fall.lip.at(-1)])lips.push({...xy(p),reach:depth*1.4+z*1.8});
 }
 const phase=(seed%8191)*.01;
 function point(x,y,wx,wy){
  let rock=0;
  for(const p of lips)rock=Math.max(rock,1-Math.hypot(x-p.x,y-p.y)/p.reach);
  const slow=.5+.24*Math.sin(.48*wx+.21*wy+phase)+.19*Math.cos(.73*wy-.27*wx);
  const fine=.08*Math.cos(2.6*wx+2.1*wy)+.055*Math.sin(5.7*wy-3.2*wx+phase);
  const spread=Math.min(1,Math.max(.05,slow+fine));
  return {x,y,rock,spread,r:z*(lake?(.35+1.13*spread):(.22+.65*spread))*(1-.55*rock)};
 }
 for(const poly of body.polygons)for(const ring of [poly.outer,...poly.holes]){
  let a=ring.at(-1);
  for(const b of ring){
   const p=xy(a),q=xy(b),pad=3*z+2,dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
   if(len>1e-6&&Math.max(p.x,q.x)>=-pad&&Math.min(p.x,q.x)<=width+pad&&Math.max(p.y,q.y)>=-pad&&Math.min(p.y,q.y)<=height+pad){
    const n=Math.min(1024,Math.ceil(len/Math.max(2,z*.27)));
    const strip=[point(p.x,p.y,a.x,a.y)];
    for(let i=1;i<=n;i++){
     const t=i/n,next=point(p.x+dx*t,p.y+dy*t,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
     strip.push(next);
    }
    edges.push({strip,nx:-dy/len,ny:dx/len});
   }
   a=b;
  }
 }
 return {lake,edges};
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

export function riverRuns(body,terrain){
 const ring=body.polygons[0].outer, marks=[],occupied=new Set();
 const cache=riverRuns.cache??=new WeakMap();
 const prev=cache.get(body);
 if(prev&&prev.bands.every((band,i)=>band===terrain.get(body.falls[i].bandId)))return prev.marks;
 // Walk the channel by crossing it from bank to bank. At bends update
 // the downstream tangent from the two intersected bank segments.
 function section(x,y,u,v){
  let lo=null,hi=null,a=ring.at(-1);
  for(const b of ring){
   const dx=b.x-a.x,dy=b.y-a.y,d=dx*u+dy*v;
   if(Math.abs(d)>1e-10){
    const t=((x-a.x)*u+(y-a.y)*v)/d;
    if(t>=0&&t<1){
     const r=(a.y-y+t*dy)*u-(a.x-x+t*dx)*v;
     const k=Math.sign(d)/Math.hypot(dx,dy);
     if(r<0&&(!lo||r>lo.r))lo={r,x:dx*k,y:dy*k};
     if(r>=0&&(!hi||r<hi.r))hi={r,x:dx*k,y:dy*k};
    }
   }
   a=b;
  }
  if(!lo||!hi)return null;
  const shift=(hi.r+lo.r)/2,dx=lo.x+hi.x,dy=lo.y+hi.y,len=Math.hypot(dx,dy);
  if(len<.5||hi.r-lo.r<.35)return null;
  return {x:x-v*shift,y:y+u*shift,u:dx/len,v:dy/len,width:hi.r-lo.r};
 }
 for(const fall of body.falls){
  const band=terrain.get(fall.bandId);
  if(!band||!(band.slopePercent<100))continue;
  const profile=worldShoulder(band);
  if(!profile||Math.abs(profile.amount)*1.5/profile.width<=.085)continue;
  const a=fall.lip[0],b=fall.lip.at(-1),dx=b.x-a.x,dy=b.y-a.y,w=Math.hypot(dx,dy);
  if(w<.35)continue;
  const sign=Math.sign(fall.riseMm);
  let u=sign*dy/w,v=-sign*dx/w,x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  let seed=nwGroundSeed(fall.bandId+body.id);
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let run=0;run<profile.width*2;run+=.84){
   const s=section(x,y,u,v);
   if(!s||Math.hypot(s.x-x,s.y-y)>w)break;
   u=s.u;v=s.v;x=s.x+.84*u;y=s.y+.84*v;
   const distance=profile.distance(x,y);
   if(sign>0&&distance>profile.width||sign<0&&distance<0)break;
   if(distance<=0||distance>=profile.width)continue;
   const before=profile.distance(x-u*.5,y-v*.5),after=profile.distance(x+u*.5,y+v*.5);
   const grade=profile.height(before)-profile.height(after);
   if(grade<=.085)continue;
   const strength=Math.min(1,(grade-.085)/.29);
   const key=Math.round(x)+','+Math.round(y);
   if(occupied.has(key)||rand()>.28+.72*strength)continue;
   occupied.add(key);
   const radius=Math.min(1.3,s.width*.22),shift=(rand()-.5)*s.width*.46;
   marks.push({x:x-v*shift,y:y+u*shift,u,v,radius,strength,phase:rand(),curl:rand()-.5});
  }
 }
 cache.set(body,{bands:body.falls.map(f=>terrain.get(f.bandId)),marks});
 return marks;
}

export function paintCurrent(ctx,marks,xy,z,width,height){
 if(z<1.25)return;
 const alpha=ctx.globalAlpha;
 ctx.save();ctx.lineCap='round';
 for(const m of marks){
  const p=xy(m),r=m.radius*z;
  if(r<1||p.x<-2*r||p.x>width+2*r||p.y<-2*r||p.y>height+2*r)continue;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(-m.v,m.u));
  const weight=m.strength*Math.min(1,(z-1.25)/4);
  ctx.globalAlpha=alpha*weight;
  // Taper each fleck into the current. Vary the length and spacing so
  // neighbouring patches do not form a series of cross-channel bars.
  const f=m.phase,c=m.curl;
  function streak(start,y,length,bow,thick,color){
   ctx.fillStyle=color;
   ctx.beginPath();ctx.moveTo(start*r,y*r);
   ctx.quadraticCurveTo((start+.31*length)*r,(y+bow-thick)*r,(start+length)*r,(y+c*.12)*r);
   ctx.quadraticCurveTo((start+.38*length)*r,(y+bow+thick)*r,start*r,y*r);ctx.fill();
  }
  const foam='rgba(222,252,237,.78)',light='rgba(205,246,231,.51)';
  streak(-.6,c*.2,1.7,c*.26,.44,'rgba(127,223,208,.23)');
  streak(-.35,.13,1.16,.08,.17,'rgba(23,95,110,.34)');
  streak(-.45+f*.3,0,.55+f*.7,c*.36,.105,foam);
  streak(-.48,.19+c*.16,.8-f*.48,-.12,.083,light);
  streak(-.18,-.25+c*.12,.35+f*.58,.08,.062,light);
  if(f>.38)streak(.34,.27,.37+c*.4,-.12,.065,foam);
  for(let i=0;i<4;i++){
   const t=Math.sin((i+1)*43+f*80);
   ctx.fillStyle=light;ctx.beginPath();
   ctx.arc((t*.31-.23)*r,Math.cos(i*78+c*36)*r*.32,r*(.041+t*.018),0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 ctx.restore();
}

export function nwDrawWaterScene(ctx,bodies,view,worldId,depths=null,terraces=[]){
 if(!bodies.length)return false;const doc=ctx.canvas?.ownerDocument;if(!doc?.createElement)return false;
 let cache=NW_WATER_CONTEXTS.get(ctx);if(!cache){cache={tiles:new Map(),edge:doc.createElement('canvas')};NW_WATER_CONTEXTS.set(ctx,cache);}
 const {camera,width,height}=view,xy=p=>({x:width/2+(p.x-camera.x)*camera.zoom,y:height/2-(p.y-camera.y)*camera.zoom}),seed=nwGroundSeed(worldId),origin=xy({x:0,y:0});
 function trace(target,rows){target.beginPath();for(const body of rows)for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes]){const p=xy(ring[0]);target.moveTo(p.x,p.y);for(const v of ring.slice(1)){const q=xy(v);target.lineTo(q.x,q.y);}target.closePath();}}
 // Draw only cascading channels beneath their source and receiving pools.
 // Preserve ordinary water order, including unrelated flat rivers.
 const cascades=bodies.some(b=>b.falls?.length);
 const terrain=depths&&cascades&&camera.zoom>1.25?new Map(terraces.map(a=>[a.id,a])):null;
 for(const pass of cascades?['cascade','lake','river','ocean']:['lake','river','ocean']){
  const kind=pass==='cascade'?'river':pass;
  const kindRows=bodies.filter(b=>(b.waterKind??'lake')===kind&&(pass==='cascade')===!!b.falls?.length);if(!kindRows.length)continue;
 const groups=new Map();for(const body of kindRows){const options=view.waterOptions?.(kind,body.id)??{},k=JSON.stringify(options);if(!groups.has(k))groups.set(k,{rows:[],options});groups.get(k).rows.push(body);}
 for(const {rows,options} of groups.values()){
  const key=seed+':'+kind+':'+JSON.stringify(options);let entry=cache.tiles.get(key);
  if(entry){cache.tiles.delete(key);cache.tiles.set(key,entry);}else{
   const tile=doc.createElement('canvas');tile.width=tile.height=128;const target=tile.getContext('2d'),image=target.createImageData(128,128);
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){const p=nwWaterPixel(seed,kind,x,y),base=NW_WATER_COLORS[kind],color=nwAppearanceRGB(options.color)??base;image.data.set(p.map((v,i)=>i===3?255:Math.max(0,Math.min(255,Math.round(color[i]+(v-base[i])*(options.variation??1))))),(y*128+x)*4);}
   target.putImageData(image,0,0);const pattern=ctx.createPattern(tile,'repeat');if(!pattern)return false;entry={tile,pattern};cache.tiles.set(key,entry);while(cache.tiles.size>8)cache.tiles.delete(cache.tiles.keys().next().value);
  }
  entry.pattern.setTransform({a:camera.zoom/2,b:0,c:0,d:-camera.zoom/2,e:origin.x,f:origin.y});
  ctx.save();trace(ctx,rows);ctx.clip('nonzero');ctx.fillStyle=entry.pattern;ctx.fillRect(0,0,width,height);ctx.restore();
  if(terrain&&pass==='cascade')for(const body of rows){
   const marks=riverRuns(body,terrain);
   if(!marks.length)continue;
   ctx.save();trace(ctx,[body]);ctx.clip('nonzero');
   paintCurrent(ctx,marks,xy,camera.zoom,width,height);ctx.restore();
  }
 }}
 const edge=cache.edge;
 if(edge.height>ctx.canvas.height)edge.height=ctx.canvas.height;
 if(edge.width!==ctx.canvas.width)edge.width=ctx.canvas.width;
 if(edge.height!==ctx.canvas.height)edge.height=ctx.canvas.height;
 const target=edge.getContext('2d');
 // Each body's shoreline excludes every other wet polygon. This retains islands
 // and concave boundaries while suppressing seams inside overlapping water.
 // The widest round bank stroke is 6 m, so allow 3 m on either side plus
 // raster coverage. Reject only a complete miss of the backing surface.
 // Keep every body in the fill and overlap masks, including islands.
 const transform=ctx.getTransform();
 function shorelineVisible(body){
  const {a,b,c,d,e,f}=transform;
  if(![a,d].every(Number.isFinite)||ctx.globalCompositeOperation!=='source-over'||b!==0||c!==0||e!==0||f!==0||!(a>0&&d>0))return true;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes])for(const vertex of ring){
   const {x,y}=xy(vertex);
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const pad=3*camera.zoom;
  return !((right+pad)*a < -2||(bottom+pad)*d < -2||
   (left-pad)*a>edge.width+2||(top-pad)*d>edge.height+2);
 }
 for(const body of bodies.filter(shorelineVisible)){
  const profile=depths&&['lake','river'].includes(body.waterKind)?shoreProfile(body,xy,camera.zoom,seed,width,height,depths):null;
  for(const side of ['land','water']){
  const options=view.waterOptions?.(body.waterKind??'lake',body.id)??{},bank=options.bankStrength??1,bankColor=nwAppearanceRGB(options.bankColor)??[177,157,111];
  target.resetTransform();target.clearRect(0,0,edge.width,edge.height);target.setTransform(transform);
  target.save();target.lineJoin='round';target.lineCap='round';
  if(profile)paintShore(target,profile,side,camera.zoom,bank,bankColor);
  else for(let layer=10;layer>=1;layer--){trace(target,[body]);target.lineWidth=(side==='land'?3:6)*layer/10*camera.zoom;target.strokeStyle=side==='land'?'rgba('+bankColor.join(',')+','+(.065*bank)+')':'rgba(154,211,191,'+(.075*bank)+')';target.stroke();}
  target.fillStyle='#000';target.globalCompositeOperation='destination-out';trace(target,bodies.filter(other=>other!==body));target.fill('nonzero');
  target.globalCompositeOperation=side==='land'?'destination-out':'destination-in';trace(target,bodies);target.fill('nonzero');target.restore();
  ctx.save();ctx.resetTransform();ctx.drawImage(edge,0,0);ctx.restore();
 }}
 return true;
}
