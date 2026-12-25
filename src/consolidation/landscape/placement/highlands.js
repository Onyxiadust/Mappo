// placement · highlands
import {
  goldDepth,
} from "../../elevation/render/terrace-style.js";
import {
  highlandBands,
} from "../highlands/bands.js";
import {
  lifeSizes,
} from "../../decorations/catalog/sizes.js";
import {
  lineLerp,
} from "../../decorations/geometry/lines.js";
import {markAutoDecoration} from "./identity.js";
import {nwWoodSets} from "../forest/stands.js";
import {
  nwForestRims,
} from "../forest/clearance.js";
import {
  nwGroundHash, nwPaletteRenderBounds, nwRoadTextureFrames,
} from "mappo:native";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";
import {
  r17Contains,
} from "../roads/survey.js";
import {
  styledDecoration,
} from "../../decorations/model/styles.js";

export function placeHighlands({appearance, clear, existing, limit, m, occupy, openGround, plan, project, publicRadius, rate, roadOrder, rows}){
   if(!plan.areas.some(a=>a.kind==='terrainBand'&&a.riseMm>0)||rows.length>=limit)return;
   const world=project.world,model=highlandBands(plan,world.entities);
   if(!model.size)return;
   // Where a grove owns the planting pass, its stored decorations already
   // include the plateau shrubs. A later survey must leave deletions clear.
   const woods=nwWoodSets.get(existing);
   const plantShrubs=!woods||woods.planting;
   const locked=new Set();
   for(const l of world.policies?.locks??[])locked.add(l.targetId);
   for(const r of world.policies?.rules??[])if(r.decision==='deny')locked.add(r.targetId);
   for(const rel of world.relations??[])if(locked.has(rel.id)){locked.add(rel.sourceId);locked.add(rel.targetId)}
   const protectedAreas=plan.areas.filter(a=>a.kind==='region'&&locked.has(a.id)).flatMap(a=>a.polygons);
   const bands=[...model.values()].sort((u,v)=>v.alt-u.alt||roadOrder(u.a.id,v.a.id));
   // Preserve full sampling on compact maps. For larger maps taper the
   // trial budget by area, down to a third to leave room for woodland and
   // shoreline. Only one-time planting needs the original saved-site grid.
   const {minX,minY,maxX,maxY}=plan.bounds;
   const extent=(maxX-minX)*(maxY-minY);
   const trials=woods?.planting?limit-rows.length:limit/Math.max(1,Math.min(3,extent/(600*600)));
   let span=0,area=0;
   for(const t of bands){
    const p=t.a.polygons[0].outer,b=nwPaletteRenderBounds(p);
    span+=2*(b.x1-b.x0+b.y1-b.y0);area+=(b.x1-b.x0)*(b.y1-b.y0);
   }
   const spacing=Math.max(1,Math.sqrt(area/(trials*136)),span/(trials*32));
   const masks=nwForestRims(plan.areas,m);
   const reserved=(p,r)=>protectedAreas.some(poly=>!clear(p,poly.outer,r,true,false)&&
     !poly.holes.some(h=>clear(p,h,r,true,true)));
   const inside=(p,poly)=>r17Contains(p,poly.outer)&&!poly.holes.some(h=>r17Contains(p,h));
   const styles=new Map((appearance?.objects??[]).filter(o=>o.settings.mountain).map(o=>[o.targetId,o.settings.mountain.texture]));
   function tag(kind,where){
    const rule=placementTags[kind];
    return rule.mode!=='manual'&&rule.tags.includes(where);
   }
   function addPiece(k,where,p,angle,variant,scale,density,...slot){
    if(rows.length>=limit||!tag(k,where))return false;
    const theta=Math.atan2(Math.sin(angle),Math.cos(angle));
    const d=styledDecoration(k,p.x||0,p.y||0,theta*180/Math.PI||0,variant);
    d.scale=scale;
    if(density!==undefined)d.density=density;
    const stone=k==='bedrock'||k==='rockfall';
    // A disc per third of a slab covers its corners without a false
    // rejection on a long, narrow shelf. Check the projected cliff too.
    const n=stone?3:1,[w,h]=stone?lifeSizes[k]:[0,0];
    const radius=stone?scale*Math.hypot(w/n,h)/2+.08:k==='shrub'?d.size*scale*1.34:publicRadius(k,scale);
    const samples=[];
    for(let j=0;j<n;j++){
     const offset=(j-1)*scale*w/n;
     const q={x:p.x+Math.cos(theta)*offset,y:p.y+Math.sin(theta)*offset,radius};
     if(!openGround(q,radius)||reserved(q,radius)||!masks(q,radius))return false;
     samples.push(q);
    }
    rows.push(markAutoDecoration(d,where,...slot));
    for(const q of samples)occupy(q);
    return true;
   }
   function run(t,poly,rim,part){
    const {a,alt,grade,summit}=t;
    const points=poly.outer,b=nwPaletteRenderBounds(points);
    const width=b.x1-b.x0,height=b.y1-b.y0;
    if(Math.min(width,height)<2)return;
    const seed=Math.imul(t.seed,7352871)^Math.round(b.x0*7)^Math.imul(65537,Math.round(b.y0*7));
    const roll=(i,k)=>nwGroundHash(seed,i,k);
    const top=p=>inside(p,poly)&&!t.children.some(child=>child.polygons.some(inner=>inside(p,inner)));
    const texture=styles.get(t.root);
    function stoneStyle(u){
     if(texture==='sandstone')return u<.85?0:2;
     if(summit)return u<.65?1:2;
     return u<.62?0:u<.82?2:1;
    }
    if(rim){
     const frame=nwRoadTextureFrames([...points,points[0]]);
     let winding=0;
     for(const {a,b} of frame)winding+=a.x*b.y-b.x*a.y;
     const dir=Math.sign(winding);
     const last=frame.at(-1);if(!last||!dir)return;
     const length=last.distance+last.length;
     const count=Math.max(1,Math.round(length/(46*spacing)));
     let j=0;
     for(let i=0;i<count&&rows.length<limit;i++){
      const pos=(i+.11+.78*roll(i,1))*length/count;
      while(j+1<frame.length&&frame[j+1].distance<=pos)j++;
      const f=frame[j];
      // Choose tangent so the local negative Y of a rockfall points
      // down the exterior of the polygon, for either ring orientation.
      const u=dir*Math.cos(f.angle),v=dir*Math.sin(f.angle);
      const normal={x:v,y:-u},projection=Math.max(0,.38*v+u);
      const base=grade>=.52&&a.riseMm>=1000&&roll(i,2)<.19+.55*Math.min(1,projection);
      const chance=base?(.28+.65*grade):(.44+.24*alt+.12*grade);
      if(roll(i,3)>rate*chance)continue;
      const p=lineLerp(f.a,f.b,(pos-f.distance)/f.length);
      const turn=Math.atan2(v,u)+(roll(i,4)-.5)*(base?.16:.49);
      const drop=goldDepth(a.slopePercent)*Math.min(34,Math.min(width,height)*1.44,2+3*Math.sqrt(a.riseMm*.006))/6;
      const r=roll(i,6),material=stoneStyle(roll(i,7));
      const density=55+Math.floor(42*roll(i,8));
      for(const factor of [1,.71]){
       const scale=(base?1.12+r*.53:1.32+.66*r)*factor;
       const d=base?Math.max(1,projection*drop+.47)+2.47*scale:
        -(2.25*scale+1.64+2.42*roll(i,9));
       const q={x:p.x+normal.x*d,y:p.y+normal.y*d};
       if(base?inside(q,poly):!top(q))continue;
       if(addPiece(base?'rockfall':'bedrock',base?'base':'rim',q,turn,material,scale,density,a.id,part,i))break;
      }
     }
     return;
    }
    // Irregular clumps instead of a uniform lawn. On the last shelf
    // only a few low wiry tufts survive beside larger exposed outcrops.
    const step=spacing*(summit?16.5:12.5);
    const nx=Math.max(1,Math.round(width/step)),ny=Math.max(1,Math.round(height/step));
    // Bedding follows the mountain's main axis with small local breaks.
    const grain=(height>width?Math.PI/2:0)+(roll(17,57)-.5)*.72;
    for(let y=0;y<ny&&rows.length<limit;y++)for(let x=0;x<nx&&rows.length<limit;x++){
     const i=y*nx+x;
     if(roll(i,101)>=rate*(summit?.97:.24+.58*t.grass))continue;
     const center={x:b.x0+width*(x+.14+.72*roll(i,102))/nx,y:b.y0+height*(y+.14+.72*roll(i,103))/ny};
     if(summit){
      const outcrop=roll(i,104)<.59;
      const angle=grain+1.13*(roll(i,105)-.5),material=stoneStyle(roll(i,106));
      // Select from positions in this cell. Crowded summits receive
      // smaller slabs on the last three tries. Clearance stays constant.
      for(let attempt=0;attempt<6;attempt++){
       const p=attempt===0?center:{
        x:b.x0+width*(x+.06+.88*roll(i,200+attempt))/nx,
        y:b.y0+height*(y+.06+.88*roll(i,210+attempt))/ny};
       // The corners of small, irregular caps often lie completely
       // outside the polygon. Bias late attempts toward sheltered ground.
       if(attempt>=2){
        const pull=[0,0,.32,.17,.44,.64][attempt];
        p.x+=((b.x0+b.x1)*.5-p.x)*pull;
        p.y+=((b.y0+b.y1)*.5-p.y)*pull;
       }
       if(!top(p))continue;
       const factor=attempt<3?1:attempt<5?.76:.59;
       if(outcrop){
        if(!addPiece('bedrock','summit',p,angle,material,(1.38+.82*roll(i,107))*factor,62+Math.floor(37*roll(i,108)),a.id,part,x,y))continue;
       }else if(!addPiece('tuft','summit',p,roll(i,109)*6.28,2,.78+.38*roll(i,110),undefined,a.id,part,x,y))continue;
       break;
      }
      continue;
     }
     if(!top(center))continue;
     const count=1+Math.floor(roll(i,111)*4.25),flora=roll(i,112);
     const color=roll(i,113)<.39?0:roll(i,113)<.86?1:2;
     for(let j=0;j<count;j++){
      const r=k=>roll(i,120+j*10+k);
      const f=r(0)*6.28,l=j===0?0:1.84+r(1)*2.47;
      const p={x:center.x+l*Math.cos(f),y:center.y+l*Math.sin(f)};
      if(!top(p))continue;
      const k=flora<.14&&j===0?'shrub':flora<.55&&r(2)>.24?'wildflowers':'tuft';
      if(k==='shrub'&&!plantShrubs)continue;
      const variant=k==='tuft'?(alt>.68||r(3)<.22?2:r(3)<.76?1:0):k==='shrub'?Math.floor(r(4)*3):color;
      addPiece(k,'plateau',p,r(5)*6.28,variant,.85+.59*r(6),undefined,a.id,part,x,y,j);
     }
    }
   }
   // Give every level a chance at rock before adding the smaller plants.
   for(const rim of [true,false])for(const t of bands){
    if(rows.length>=limit)return;
    if(locked.has(t.a.id)||locked.has(t.root))continue;
    for(const [part,poly] of t.a.polygons.entries())run(t,poly,rim,part);
   }
}
