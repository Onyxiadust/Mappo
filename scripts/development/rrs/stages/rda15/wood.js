// RDA-15. The generated wild paint and the scatter source share an
// outline. Studio has the live link. The saved copies have equal points.
const nwWoodSets=new WeakMap();
function nwWoodKey(shape){
 return JSON.stringify(shape.polygons.map(p=>[p.outer,...p.holes].map(r=>r.map(v=>[v.x,v.y]))));
}
function nwWoodDistance(p,polygons){
 let distance=Infinity,inside=false;
 for(const polygon of polygons){
  let hit=false,near=Infinity;
  for(const ring of [polygon.outer,...polygon.holes]){
   let a=ring[ring.length-1];
   for(const b of ring){
    const dx=b.x-a.x,dy=b.y-a.y,u=p.x-a.x,v=p.y-a.y;
    if((a.y>p.y)!==(b.y>p.y)&&u<dx*v/dy)hit=!hit;
    const t=Math.min(1,Math.max(0,(dx*u+dy*v)/(dx*dx+dy*dy||1)));
    near=Math.min(near,(u-t*dx)**2+(v-t*dy)**2);
    a=b;
   }
  }
  if(hit){distance=Math.min(distance,near);inside=true}
 }
 return inside?Math.sqrt(distance):0;
}
function nwWoodland(instances,sources,palette,links=null){
 if(!sources?.length||!palette?.paintLayers?.length)return null;
 const old=nwWoodSets.get(instances);
 if(old&&old.palette===palette&&old.sources===sources)return old;
 const layer=palette.paintLayers.find(l=>l.key==='wild');
 const pack=palette.libraries.find(l=>l.key==='wild')?.pack;
 if(!layer||pack?.lineage!=='5d24512d84a04b309f29d3e6856837aa')return null;
 const byId=new Map(),byShape=new Map(),plots=new Map(),bySource=new Map();
 for(const op of layer.operations){
  const b=op.binding;
  if(op.mode!=='paint'||op.shape.kind!=='polygon'||b?.libraryKey!=='wild'||b.slot!=='ground.fill'||
     !['wood','high'].includes(b.recipeKey))continue;
  const recipe=pack.recipes.find(r=>r.key===b.recipeKey);
  if(recipe?.material.kind!=='solid'||recipe.material.color!==nwWildColors[b.recipeKey]||recipe.opacity!==.74)continue;
  byId.set(op.key,op);
  if(!links)byShape.set(nwWoodKey(op.shape),op);
 }
 if(!byId.size)return null;
 for(const s of sources){
  const first=s.operations[0];
  if(first?.key!=='grove'||first.mode!=='paint'||first.shape.kind!=='polygon')continue;
  const op=links?byId.get(links.get(s.key)):byShape.get(nwWoodKey(first.shape));
  if(!op||plots.has(op.shape))continue;
  const plot={source:s,shape:op.shape,high:op.binding.recipeKey==='high',trees:[],cells:new Map(),
   step:Math.max(2,Math.min(s.cellMetres,30)),seed:nwGroundSeed(s.key)^s.seed};
  plots.set(op.shape,plot);bySource.set(s.key,plot);
 }
 if(!plots.size)return null;
 for(const i of instances){
  const p=bySource.get(i.sourceKey);
  if(!p||i.appearance.kind!=='builtin'||!['oak','pine','shrub'].includes(i.appearance.key))continue;
  p.trees.push(i);
  const key=Math.floor(i.x/p.step)+','+Math.floor(i.y/p.step);
  if(!p.cells.has(key))p.cells.set(key,[]);
  p.cells.get(key).push(i);
 }
 const key=[];
 for(const p of plots.values()){
  // Keep the low-density pockets of the accepted forest open. No
  // thinning or moving the original selectable scatter instances.
  p.gaps=nwWoodOpenings(p);
  key.push([p.source.key,p.source.seed,p.source.density,p.source.variants,p.source.operations,
   p.source.exclusions,p.source.suppressed,p.shape]);
 }
 const set={palette,sources,plots,key:JSON.stringify(key)};
 nwWoodSets.set(instances,set);
 return set;
}
function nwWoodOpenings(p){
 const {step,trees,shape,cells}=p;
 const gaps=[];
 if(trees.length<12)return gaps;
 for(const poly of shape.polygons){
  const {x0,x1,y0,y1}=nwPaletteRenderBounds(poly.outer);
  if(Math.min(x1-x0,y1-y0)<4*step)continue;
  let best=null;
  const stride=Math.max(step*.48,(x1-x0)/17,(y1-y0)/17);
  for(let y=y0+step;y<y1-step;y+=stride)for(let x=x0+step;x<x1-step;x+=stride){
   if(nwWoodDistance({x,y},[poly])<1.45*step)continue;
   const ix=Math.floor(x/step),iy=Math.floor(y/step);
   let room=1.8*step,treesAround=0;
   for(let i=ix-2;i<=ix+2;i++)for(let j=iy-2;j<=iy+2;j++){
    const local=cells.get(i+','+j);
    if(!local)continue;
    for(const tree of local){
     const d=Math.hypot(x-tree.x,y-tree.y);
     if(d<2.4*step)treesAround++;
     if(tree.appearance.key!=='shrub')room=Math.min(room,d-tree.radius);
    }
   }
   if(room<step*.88||treesAround<4)continue;
   const score=room*(.96+.08*nwGroundHash(p.seed,ix,iy));
   if(!best||score>best.score)best={x,y,r:room,score};
  }
  if(best)gaps.push(best);
 }
 return gaps;
}

// Small shared sprites give moss a broken edge and mix cool forest
// shade with the underlying meadow. They never depend on camera or zoom.
const nwWoodBrushes=new Map();
function nwWoodBrush(ctx,variant,kind){
 const key=kind+variant;
 const prior=nwWoodBrushes.get(key);
 if(prior&&!prior.getContext('2d').isContextLost?.())return prior;
 const n=144;
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):ctx.canvas.ownerDocument.createElement('canvas');
 c.width=c.height=n;
 const g=c.getContext('2d'),buf=g.createImageData(n,n),pixels=buf.data;
 const seed=6717+variant*97;
 const soil=kind==='soil',light=kind==='glade',high=kind==='high';
 const color=light?[227,212,142]:soil?[103,82,48]:high?[67,99,76]:[91,111,57];
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
  const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,d=Math.sqrt(u*u+v*v);
  if(d>=1)continue;
  const a=nwGroundNoise(seed,x*.044,y*.044,16)-.5,b=nwGroundNoise(seed+2,x*.18,y*.18,32)-.5;
  const f=nwGroundHash(seed,x,y)-.5;
  const t=Math.max(0,Math.min(1,(1-d+a*.36+b*.16+f*.09)*(soil?2:1.29)));
  const tint=27*a+17*b+12*f;
  pixels[k]=color[0]+tint;pixels[k+1]=color[1]+tint;pixels[k+2]=color[2]+tint*.75;
  pixels[k+3]=Math.min(1,(1-d)*9)*255*t*t*(3-2*t)*(.89+.20*b+.1*f);
 }
 g.putImageData(buf,0,0);
 if(soil){
  // Tiny glints of leaf litter in the soil stain. Larger plants are
  // editable rows, these marks belong to the ground coverage control.
  for(let j=0;j<32;j++){
   const a=(j%3)*2.094+variant+nwGroundHash(seed,j,2)*.76;
   const r=n*(.255+.156*nwGroundHash(seed,j,3));
   const x=n/2+r*Math.cos(a),y=n/2+r*Math.sin(a);
   g.beginPath();g.ellipse(x,y,1.25+nwGroundHash(seed,j,1),.8,a+j*1.7,0,Math.PI*2);
   g.fillStyle=['#ffcb71','#a05a2a','#d99c40','#583e21'][j%4];g.fill();
  }
 }
 nwWoodBrushes.set(key,c);
 return c;
}
function nwWoodFloor(ctx,plot,xy,z,w,h,amount){
 if(!amount||!plot.trees.length)return;
 const alpha=ctx.globalAlpha*Math.min(1,amount/100);
 const {trees,gaps,step,high,seed}=plot;
 if(!plot.marks){
  const marks=[];
  for(const t of trees){
   const edge=nwWoodDistance(t,plot.shape.polygons),r=t.radius;
   const bush=t.appearance.key==='shrub';
   const radius=Math.min(edge,Math.max(2.8*r,step*(bush?.84:1.81)));
   if(radius>0)marks.push({x:t.x,y:t.y,r,radius,bush,v:(t.priority>>>0)%4});
  }
  plot.marks=marks;
 }
 function dab(kind,v,x,y,r,opacity,squash=1){
  if(r<=0||x+r<0||y+r<0||x-r>w||y-r>h)return;
  ctx.globalAlpha=alpha*opacity;
  ctx.drawImage(nwWoodBrush(ctx,v,kind),x-r,y-r*squash,2*r,2*r*squash);
 }
 const original=ctx.globalAlpha;
 for(const m of plot.marks){
  const {x,y}=xy(m);
  dab(high?'high':'moss',m.v,x,y,m.radius*z,m.bush?.36:.58);
 }
 for(const gap of gaps){
  const {x,y}=xy(gap),r=gap.r*z;
  dab('glade',seed&1,x,y,r*1.74,.82,1);
  dab('glade',1,x-r*.69,y-r*.31,r*1.25,.62,.9);
 }
 for(const m of plot.marks)if(!m.bush){
  const {x,y}=xy(m);
  dab('soil',m.v,x,y,Math.min(m.r*1.49,m.radius)*z,.44);
 }
 ctx.globalAlpha=original;
}
