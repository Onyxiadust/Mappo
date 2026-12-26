import {nwRenderBuffer,nwWorldToScreen} from "mappo:native";
import {rel10dPrefix,rel10dContours} from "../../elevation/terrain/contours.js";
import {rel10dDraw} from "../../camera/labels/contours.js";
import {nwContourField} from "./contour-field.js";

// Standard project terrain has its own elevations. Keep the survey separate
// from the High Pass road model, and annotations out of reusable map tiles.
export function nwDrawWorldContours(ctx,{scene,view},options){
 if(!rel10dContours||view.mode==='physical'||options.live)return;
 const {plan}=scene,{width,height,camera}=view;
 const terraces=plan.areas.filter(a=>a.kind==='terrainBand');
 if(!terraces.length||terraces.some(a=>a.id.startsWith(rel10dPrefix)))return;
 let field=nwDrawWorldContours.last;
 if(!field||field.terraces.length!==terraces.length||terraces.some((a,i)=>a!==field.terraces[i])){
  const ink=field?.ink??nwRenderBuffer(ctx.canvas.ownerDocument);
  const bands=terraces.map(a=>({id:a.id,ring:a.polygons[0].outer,rise:a.riseMm/1000,
   slope:a.slopePercent??100,level:a.heightMm/1000,generated:a.generatedTerrain}));
  field=nwDrawWorldContours.last={...nwContourField(terraces),terraces,bands,ink};
 }
 const xy=p=>nwWorldToScreen(p,camera,width,height);
 const overlay={};
 const paint=rel10dDraw(field,ctx,xy,camera,width,height,plan,options.terrainMode==='relief',0,0,overlay);
 paint?.();
 overlay.paintContours?.(ctx,0,0,1,width,height,true);
}
