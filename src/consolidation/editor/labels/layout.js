// labels · layout · nwMountPreview
import {
  collectBuildingLabels, review,
} from "mappo:context";

export let stillSigns=null;

export const noSigns={placed:[],anchors:[],boxes:[]};

export function signBoundsAt(memo,i){return memo.boxes[i];}

export function prepareBuildingLabels(ctx,view,plan,live,width,height,moving=false){
  if(moving||live||review)return null;
  return collectBuildingLabels(ctx,view,plan,live,width,height,moving,true);
 }
