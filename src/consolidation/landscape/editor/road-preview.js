// editor · road preview · nwMountPreview
import {
  ctx, doc, gesture,
} from "mappo:context";
import {
  r17Bases, r17Materials, r17Tile,
} from "../roads/textures.js";

export function warmRoadTiles(){
 // A cold popup should not have to bake all five sample tiles at once.
 if(globalThis.requestIdleCallback){
  const pending=Object.keys(r17Bases);
  const warm=deadline=>{
   if(!gesture&&!doc.hidden&&deadline.timeRemaining()>9){
    while(pending.length&&r17Materials.has(pending[0]))pending.shift();
    if(pending.length)r17Tile(ctx,pending.shift());
   }
   if(pending.length&&!doc.hidden)requestIdleCallback(warm);
  };
  requestIdleCallback(warm);
 }
}

warmRoadTiles();
