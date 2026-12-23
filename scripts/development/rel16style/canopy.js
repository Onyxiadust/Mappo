// Keep crown silhouettes and rotation. Lighting stays in map coordinates.
const crownCache=new WeakMap();
function drawLitCrown(ctx,sprite,i,x,y,r){
 const angle=nwScatterDrawRotation(i),sector=Math.round(angle*4/Math.PI);
 let cache=crownCache.get(sprite);
 if(!cache){cache=new Map();crownCache.set(sprite,cache);}
 const make=()=>{
  const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(192,192):document.createElement('canvas');
  c.width=c.height=192;return c;
 };
 if(!cache.has('mask')){
  const c=make(),b=c.getContext('2d');
  b.drawImage(sprite,0,0);b.globalCompositeOperation='source-in';
  b.fillStyle='#392c20';b.fillRect(0,0,192,192);
  cache.set('mask',c);
 }
 const mask=cache.get('mask');
 if(!cache.has(sector)){
  const c=make(),b=c.getContext('2d');
  for(const [u,v] of [[-2,0],[2,0],[0,-2],[0,2]])b.drawImage(mask,u,v);
  b.drawImage(sprite,0,0);
  b.globalCompositeOperation='source-atop';
  const t=(1-sector)*Math.PI/4,dx=87*Math.cos(t),dy=87*Math.sin(t);
  const wash=b.createLinearGradient(96-dx,96-dy,96+dx,96+dy);
  wash.addColorStop(0,'rgba(240,212,133,.32)');wash.addColorStop(.42,'rgba(173,143,90,.14)');
  wash.addColorStop(.66,'rgba(81,66,40,.20)');wash.addColorStop(1,'rgba(39,33,25,.62)');
  b.fillStyle=wash;b.fillRect(0,0,192,192);
  cache.set(sector,c);
 }
 const offset=r*(i.appearance.key==='shrub'?.17:.33);
 ctx.save();ctx.translate(x,y);
 ctx.save();ctx.translate(offset,offset);ctx.rotate(angle);ctx.globalAlpha*=.19;
 ctx.drawImage(mask,-r,-r,2*r,2*r);ctx.restore();
 ctx.rotate(angle);ctx.drawImage(cache.get(sector),-r,-r,2*r,2*r);ctx.restore();
}
