// placement · authored
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  lineEdges,
} from "../geometry/lines.js";
import {
  nwEstateBounds,
} from "mappo:native";
import {
  yardObject,
} from "../model/records.js";

export function reserveSavedRows({add, m, occupy, owners}){
  for(const [id,lot] of owners)if(lot.saved)for(const r of lot.rows){
   const o=yardObject(id,lot.anchor,r,0);
   if(o.points.length){
    const pad=r.scale*(lifeSizes[r.kind]?.[1]??1);
    add(nwEstateBounds(o.points,m),pad,{line:lineEdges(o.points,r.closed),pad});
   }else occupy({x:o.x,y:o.y,radius:r.scale*(o.plant?r.size:Math.hypot(r.size,r.depth??lifeSizes[r.kind]?.[1]??r.size)/2)});
  }
}
