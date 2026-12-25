// editing · commit
import {
  freeYard,
} from "../persistence/ownership.js";
import {
  nwEmptyCanvas,
} from "mappo:native";

export function yardUpdate(view,id,rows,independent=false){
 if(id===freeYard){
  const state={...(view.document.canvas??nwEmptyCanvas())};
  if(!independent&&state.decorationDensity!==undefined)state.landscapeEdited=true;
  if(rows.length)state.decorations=rows;else delete state.decorations;
  return state;
 }
 const state=view.document.canvas??nwEmptyCanvas(),objects=state.objects.slice();
 const i=objects.findIndex(o=>o.targetId===id);
 objects[i<0?objects.length:i]={targetId:id,settings:{...objects[i]?.settings,yard:rows}};
 return {...state,objects};
}
