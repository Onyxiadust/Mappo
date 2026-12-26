// settlement · layers
import {
  r19Activity,
} from "./activity.js";
import {
  r19Approach,
} from "./approaches.js";
import {
  r19Pens,
} from "./brushes.js";
import {
  r19Soil,
} from "./soil.js";
import {
  vergeDensity,
} from "../ground/settings.js";

export function r19Paint(ctx,land,view,items,coverage){
 const pens=r19Pens(ctx,view),strength=coverage/100,detail=strength*vergeDensity/100;
 pens.enter();
 try{
  // Shared meadow between unpainted lots helps each yard blend into
  // its neighbours. Never carry that wash across raised cliff faces.
  if(land.flat)for(const lot of land.lots.values()){
   if(lot.custom||!pens.visible(lot.b,7))continue;
   for(const t of lot.beds){
    const radius=Math.min(5,t.w*.67,t.h*.8);
    pens.mark(t.x,t.y,t.w+radius,t.h+radius,t.angle,'grass',strength*.41);
   }
  }
  for(const lot of land.lots.values())r19Soil(ctx,lot,pens,strength,detail);
  if(items?.length)r19Activity(ctx,items,view,pens,land,strength);
 }finally{ctx.restore()}
}

export function r19Entries(ctx,land,view,coverage,styled){
 const pens=r19Pens(ctx,view),strength=coverage/100;
 pens.enter();
 try{
  for(const path of land.paths.values())if(!styled(path.path,'path'))r19Approach(path,pens,.64+.36*strength,strength*vergeDensity/100);
 }finally{ctx.restore()}
}
