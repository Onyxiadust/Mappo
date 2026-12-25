// forest · stands
import {
  nwCreateStructureMeter, nwGroundHash, nwGroundSeed, nwPaletteRenderBounds, nwWildColors,
} from "mappo:native";
import {
  nwForestRims,
} from "./clearance.js";

export const nwWoodSets=new WeakMap();

export function nwWoodKey(shape){
 return JSON.stringify(shape.polygons.map(p=>[p.outer,...p.holes].map(r=>r.map(v=>[v.x,v.y]))));
}

export function nwWoodDistance(p,polygons){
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

export function nwWoodland(instances,sources,palette,links=null,areas=null,decorations=null){
 // Studio previews still have their live forest sources. Only the accepted
 // scene can supply independent Decor crowns for woodland ground detail.
 const useDecor=!links&&decorations?.length;
 const old=nwWoodSets.get(instances);
 if(old&&old.palette===palette&&old.sources===sources&&old.areas===areas&&old.links===links&&old.decorations===decorations)return old;
 if(old)nwWoodSets.delete(instances);
 if(!palette?.paintLayers?.length||!sources?.length&&!useDecor)return null;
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
 for(const s of sources??[]){
  const first=s.operations[0];
  if(first?.key!=='grove'||first.mode!=='paint'||first.shape.kind!=='polygon')continue;
  const op=links?byId.get(links.get(s.key)):byShape.get(nwWoodKey(first.shape));
  if(!op||plots.has(op.shape))continue;
  const plot={source:s,shape:op.shape,high:op.binding.recipeKey==='high',trees:[],cells:new Map(),
   step:Math.max(2,Math.min(s.cellMetres,30)),seed:nwGroundSeed(s.key)^s.seed};
  plots.set(op.shape,plot);bySource.set(s.key,plot);
 }
 function index(p,i){
  p.trees.push(i);
  const key=Math.floor(i.x/p.step)+','+Math.floor(i.y/p.step);
  if(!p.cells.has(key))p.cells.set(key,[]);
  p.cells.get(key).push(i);
 }
 for(const i of instances){
  const p=bySource.get(i.sourceKey);
  if(!p||i.appearance.kind!=='builtin'||!['oak','pine','shrub'].includes(i.appearance.key))continue;
  index(p,i);
 }
 const key=[];
 if(useDecor){
  const regions=[];
  for(const op of byId.values()){
   const p=plots.get(op.shape);
   if(p?.source.variants.some(v=>v.appearance.kind==='builtin'&&['oak','pine','shrub'].includes(v.appearance.key)))continue;
   for(const polygon of op.shape.polygons)regions.push({op,polygon,...nwPaletteRenderBounds(polygon.outer)});
  }
  // These marks live only in the woodland index. The ordinary decoration
  // remains the sole drawable, editable and saved copy of each plant.
  for(const row of decorations){
   const {kind,x,y}=row;
   if(kind!=='oak'&&kind!=='spruce'&&kind!=='shrub')continue;
   for(const {op,polygon,x0,x1,y0,y1} of regions){
    if(x<x0||x>x1||y<y0||y>y1||!nwWoodDistance(row,[polygon]))continue;
    let p=plots.get(op.shape);
    if(!p){
     // A planted grove still has a painted floor and can support ordinary
     // companion decorations. This local index never creates scatter.
     const source={key:op.key,seed:0};
     p={source,shape:op.shape,high:op.binding.recipeKey==='high',trees:[],cells:new Map(),step:6,seed:nwGroundSeed(op.key)};
     plots.set(op.shape,p);
    }
    const id=op.key+':'+kind+':'+x+':'+y;
    const radius=row.size*row.scale*(kind==='spruce'?.5:1);
    index(p,{x,y,radius,id,priority:nwGroundSeed(id),appearance:{kind:'builtin',key:kind==='spruce'?'pine':kind}});
    key.push([id,radius]);
    break;
   }
  }
 }
 if(!plots.size)return null;
 let gapClear;
 for(const p of plots.values()){
  // Keep the low-density pockets of the accepted forest open. No
  // thinning or moving the original selectable scatter instances.
  p.gaps=nwWoodOpenings(p);
  // A run of unplantable ledges is not a glade. Keep the warm wash
  // and its clear space confined to an actual opening on one shelf.
  if(areas&&p.gaps.length){
   gapClear??=nwForestRims(areas,nwCreateStructureMeter());
   p.gaps=p.gaps.filter(g=>gapClear(g,g.r*1.48));
  }
  key.push([p.source.key,p.source.seed,p.source.density,p.source.variants,p.source.operations,
   p.source.exclusions,p.source.suppressed,p.shape,p.gaps]);
 }
 const set={palette,sources,areas,links,decorations,plots,key:JSON.stringify(key)};
 nwWoodSets.set(instances,set);
 return set;
}

export function nwWoodOpenings(p){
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
