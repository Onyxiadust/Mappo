// settlement · activity
import {
  adjustableBed,
} from "../../decorations/catalog/estates.js";
import {
  itemGroundDetail,
} from "../ground/item.js";
import {
  lifeSizes,
} from "../../decorations/catalog/sizes.js";
import {
  nwGroundSeed,
} from "mappo:native";
import {
  r19Clip,
} from "./soil.js";

export const r19Kinds={
 stall:'market',merchant:'cart',fountain:'square',townwell:'well',
 hearthforge:'coal',anvil:'gravel',quench:'gravel',oreheap:'gravel',kiln:'gravel',
 sawbench:'wood',logstack:'wood',lumber:'wood',cutstone:'gravel',grindstone:'gravel',
 farmwagon:'cart',cropbed:'tilled',bale:'straw',grainbag:'straw',coop:'straw',barrow:'tilled',
 raised:'tilled',oven:'gravel',firewood:'wood',hideframe:'tilled',well:'well'
};

export function r19Activity(c,items,view,pens,land,strength){
 const {mark,grains,near,z}=pens;
 if(z<.48)return;
 for(const o of items){
  const r=o.r,kind=r19Kinds[r.kind];
  if(!kind)continue;
  const yard=land.lots.get(o.parcelId);
  if(yard?.custom||!near(o.x,o.y,10*r.scale))continue;
  const level=(itemGroundDetail(o))/100;
  const weight=strength*(1-(1-level)**4);
  if(!weight)continue;
  const seed=nwGroundSeed(o.parcelId+':'+(o.surveyIndex??o.index)+':'+r.kind);
  const theta=r.turn*Math.PI/180,s=r.scale;
  const u=Math.cos(theta)*s,v=Math.sin(theta)*s;
  function spot(x,y,w,h,color,p){
   const px=o.x+x*u+y*v,py=o.y+x*v-y*u;
   if(yard){
    // Bound each ellipse against the actual ring in brush coordinates.
    // In particular a shop stall can face a narrow side yard.
    let reach=1;
    for(const poly of yard.lot.polygons)for(const ring of [poly.outer,...poly.holes]){
     let a=ring.at(-1);
     for(const b of ring){
      const i=b.x-a.x,j=b.y-a.y,den=Math.hypot((i*v-j*u)*w,(i*u+j*v)*h);
      if(den)reach=Math.min(reach,Math.abs((px-a.x)*j-(py-a.y)*i)/den);
      a=b;
     }
    }
    const k=Math.max(.55,reach);
    w*=k;h*=k;
   }
   mark(px,py,w*s,h*s,theta,color,p*weight);
  }
  const grit=(x,y,w,h,color,n,p,k=0)=>grains(o.x+x*u+y*v,o.y+x*v-y*u,theta,w*s,h*s,seed+k,color,n,p*weight);
  if(yard){c.save();r19Clip(c,yard.lot)}
  if(kind==='market'){
   spot(0,.8,5.8,4.45,'dust',1.17);
   spot(0,1.91,3.35,1.73,'sand',.91);
   grit(0,1.55,2.1,.94,'earth',72,.82);
   grit(-.32,1.51,1.78,.59,'straw',69,1.27);
   grit(1.14,1.71,.82,.63,'straw',31,1.31,992);
  }else if(kind==='square'||kind==='well'){
   const market=kind==='square'&&!yard;
   spot(0,0,market?8.7:3.78,market?8.7:3.66,'dust',market?1.31:.83);
   if(market)spot(0,3.77,3.5,6.6,'walk',1.04);
   spot(0,0,3.8,3.62,'yard',.77);
   grit(0,0,4.5,4.1,'earth',170,.65);
  }else if(kind==='coal'){
   spot(.12,.23,3.89,3.14,'yard',1.32);
   spot(0,.23,2.46,2.22,'ash',1.15);
   spot(-.34,.98,1.14,1.27,'ash',.91);
   grit(0,.32,2.16,1.94,'coal',167,1.09);
   grit(-.24,1.22,.9,.64,'coal',73,1.19,89);
  }else if(kind==='gravel'){
   spot(0,.12,2.16,1.91,'yard',.95);
   grit(.24,.18,1.68,1.54,'coal',47,.81);
  }else if(kind==='cart'){
   spot(0,0,3.67,2.5,'clay',1);
   for(const i of [-1,1])spot(-1,.81*i,2.95,.31,'soil',.82);
   grit(-.5,.5,2.19,1.03,'earth',45,.82);
  }else if(kind==='straw'||kind==='wood'){
   spot(.02,0,2.45,1.93,'clay',.93);
   grit(.08,.3,1.73,1.39,'straw',kind==='wood'?20:64,1);
  }else if(kind==='tilled'){
   const w=(adjustableBed(r.kind)?r.size:lifeSizes[r.kind][0])*.5,h=(r.depth??lifeSizes[r.kind]?.[1]??2)*.5;
   spot(0,0,w+1.45,h+1.38,'soil',1.05);
   grit(0,0,w+.56,h+.56,'earth',46,.64);
  }
  if(yard)c.restore();
 }
}
