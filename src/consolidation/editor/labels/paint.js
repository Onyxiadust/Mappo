// labels · paint · nwMountPreview
import {
  collectBuildingLabels, movingSignMetrics, signBoundsAt, visibleSigns,
} from "mappo:context";
import {
  nwDrawTradeSigns,
} from "./trade.js";

export function drawBuildingLabels(ctx,view,plan,live,width,height,moving=false,prepared=null,intersects=null){
  if(!prepared)return collectBuildingLabels(ctx,view,plan,live,width,height,moving,false);
  // Hit testing sees every sign, even when only a few need fresh ink.
  visibleSigns=prepared.placed;
  if(!visibleSigns.length){prepared.fresh=null;return;}
  let ink=null;
  if(intersects){
   ink=new Uint8Array(visibleSigns.length);
   let count=0;
   for(let i=0;i<ink.length;i++){
    const {x0,y0,x1,y1}=signBoundsAt(prepared,i);
    if(intersects(x0,y0,x1,y1)){ink[i]=1;count++;}
   }
   if(!count&&!prepared.fresh)return;
  }
  nwDrawTradeSigns(ctx,[],width,height,[],movingSignMetrics,true,prepared,false,ink);
 }
