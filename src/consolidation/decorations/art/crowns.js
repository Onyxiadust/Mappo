// art · crowns
import {
  nwScatterDrawRotation,
} from "mappo:native";

export const crownCache=new WeakMap();

export function drawLitCrown(ctx,sprite,i,x,y,r){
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

export const leafAtlas=new Map();

export function leafSprite(instance,kind){
 const address=instance.id??(instance.parcelId?.split(':').at(-1)+'/'+instance.rotationDegrees);
 let hash=2166136261;
 for(let i=0;i<address.length;i++)hash=Math.imul(hash^address.charCodeAt(i),16777619);
 const variant=(hash>>>0)%12,key=kind+variant;
 if(leafAtlas.has(key))return leafAtlas.get(key);
 let seed=(variant+31)*9473;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const size=192,canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document.createElement('canvas');
 canvas.width=canvas.height=size;
 const g=canvas.getContext('2d'),tau=2*Math.PI;
 g.translate(96,96);g.scale(90,90);
 const pine=kind==='pine',bush=kind==='shrub';
 const tones=pine?['#1b392e','#24483a','#2d5b46','#3c7053','#56865c','#83a575','#acbc79']:
 bush?['#394524','#4c5e29','#637736','#7f9145','#99a74f','#bcc369','#d6cf79']:
 [['#263b22','#354e2a','#4c6833','#64833d','#819949','#9eae58','#c2c673'],
 ['#263d2c','#304f32','#456c3c','#598446','#779e53','#98b667','#c0ca7c'],
 ['#343e20','#465326','#596b2d','#737f37','#899947','#abb557','#ccc872']][variant%3];
 function blob(x,y,r,color,n=19){
  g.beginPath();
  for(let j=0;j<n;j++){
   const a=tau*j/n,d=r*(.81+.26*random());
   g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
  }
  g.closePath();g.fillStyle=color;g.fill();
 }
 function fillPath(points,color){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  g.closePath();g.fillStyle=color;g.fill();
 }
 const R=bush ? .86 : 1;
 g.scale(R,R);


 if(pine){
  blob(0,0,.52,tones[0]);
  for(let layer=0;layer<4;layer++){
   const branches=13-layer*2,phase=random()*tau;
   for(let j=0;j<branches;j++){
    const a=phase+tau*(j+.3*random())/branches,L=(.99-layer*.2)*(.8+.18*random());
    const shade=Math.min(4,1+Math.floor(layer*.68+(.9-.55*(Math.cos(a)+Math.sin(a)))));
    g.save();g.rotate(a);
    const wing=L*.25;
    for(const sign of [-1,1]){
     const ps=[[0,0],[.38*L,sign*wing]];
     for(let k=0;k<6;k++){
      const t=.4+k*.09,s=wing*(1-t)*sign;
      ps.push([L*t,s*.84],[L*(t+.14),s*(1.25+.44*random())]);
     }
     ps.push([L,0]);
     fillPath(ps,tones[shade+(sign===1?0:1)]);
     for(let k=0;k<8;k++){
      const t=.2+random()*.63;
      fillPath([[t*L,0],[(t+.12)*L,sign*wing*(1-t)],[(t+.055)*L,0]],tones[shade+(random()<.45?2:0)]);
     }
    }
    g.restore();
   }
  }
  blob(-.02,-.03,.09,tones[5]);
 }else{
  blob(0,0,.78,tones[0],34);
  for(let layer=0;layer<3;layer++){
   const count=[12,7,3][layer],phase=random()*tau;
   for(let j=0;j<count;j++){
    const a=phase+tau*(j+random()*.32)/count,dist=[.635,.38,.125][layer]+random()*.055;
    const x=dist*Math.cos(a)-.03*layer,y=dist*Math.sin(a)-.034*layer;
    const r=.215+.092*random(),light=Math.max(1,Math.min(4,Math.round(2.05+.72*layer-.22*(x+y)+random()*.65)));
    blob(x,y,r,tones[light-1]);
    for(let k=0;k<10;k++){
     const b=tau*k/10,v=r*(.48+.28*random()),dx=v*Math.cos(b),dy=v*Math.sin(b);
     blob(x+dx,y+dy,.38*r,tones[light-(dy+dx>.08?1:0)],9);
    }
    blob(x-.03,y-.045,.77*r,tones[light]);
    for(let k=0;k<37;k++){
     const b=random()*tau,v=r*Math.sqrt(random()),dx=v*Math.cos(b),dy=v*Math.sin(b);
     const shade=light+(dy+dx<-.05?1:0)+(random()<.22?1:random()<.23?-1:0);
     g.fillStyle=tones[shade];g.beginPath();
     g.ellipse(x+dx,y+dy-.015,.019+random()*.035,.013+random()*.017,random()*tau,0,tau);g.fill();
    }
   }
  }
 }
 leafAtlas.set(key,canvas);
 return canvas;
}
