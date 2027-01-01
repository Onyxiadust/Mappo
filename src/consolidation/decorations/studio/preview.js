// studio · preview
import {
  drawParcelYards,
} from "../render/yard.js";
import {
  nwAppearanceDocumentCapabilities, nwCreateStructureMeter, nwEmptyCanvas, nwEncodeNativeDocument,
  nwEstateSurface, nwFitCamera, nwForestPreview, nwRoofOptions, nwTerrainRoofs,
} from "mappo:native";
import {
  nwDrawNative,
} from "../render/layers.js";
import {
  nwDrawScatterInstances,
} from "../render/scatter.js";

export function decoratedWorld(bytes,decorationDensity){
 const doc=JSON.parse(new TextDecoder().decode(bytes));
 doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity};
 return nwEncodeNativeDocument(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
}

export const decorationPreview=new WeakMap();

export function nwDrawStudioScene(scene,ctx,camera,w,h,mode,density=70){
 const styled=scene.propertyCanvas;
 const roofs=styled?nwTerrainRoofs(styled,{camera,width:w,height:h,architecture:nwRoofOptions()},scene.worldId):null;
 const wild=nwForestPreview(scene);
 const scenery=target=>{
  const view={camera,width:w,height:h};
  if(wild)nwDrawScatterInstances(target,wild.instances,wild.project,view);
  let entry=decorationPreview.get(scene);
  if(!entry||entry.density!==density){
   const doc=scene.bytes&&!wild?.project?JSON.parse(new TextDecoder().decode(scene.bytes)):null;
   entry={density,project:wild?.project??doc?.project,appearance:{...(styled??doc?.canvas),decorationDensity:density}};
   decorationPreview.set(scene,entry);
  }
  drawParcelYards(target,scene.plan,entry.project,scene.forestDrafts??wild,wild?.instances??[],view,entry.appearance);
 };
 nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,[],nwEstateSurface(styled),null,roofs,scenery,null,false,mode);
 return {wild,styled};
}

export function nwStudioOverview(scene,{w,h,mode,camera,density}){
 const image=new OffscreenCanvas(w,h),x=scene.recipe.width/2,y=scene.recipe.height/2;
 camera??=nwFitCamera({minX:-x,maxX:x,minY:-y,maxY:y},w,h);
 nwDrawStudioScene(scene,image.getContext('2d'),camera,w,h,mode,density);
 return image.transferToImageBitmap();
}
