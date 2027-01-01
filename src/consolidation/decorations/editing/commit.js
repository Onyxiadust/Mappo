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
  if(!independent&&state.decorationDensity!==undefined){
   // An explicit snapshot already contains the final visible rows.
   state.landscapeEdited=true;
   delete state.decorationEdits;
  }
  if(rows.length)state.decorations=rows;else delete state.decorations;
  return state;
 }
 const state=view.document.canvas??nwEmptyCanvas(),objects=state.objects.slice();
 const i=objects.findIndex(o=>o.targetId===id);
 objects[i<0?objects.length:i]={targetId:id,settings:{...objects[i]?.settings,yard:rows}};
 return {...state,objects};
}

// The free lot is a display list: stored rows followed by automatic scenery.
// A connected line can change several rows, but only those rows belong to
// this transaction. Indexes are valid within this frame, never across saves.
export function yardTransaction(view,id,lot,rows,action,index){
 const add=action==='add'||action==='copy',remove=action==='delete';
 const stale={error:'The decoration changed. Select it again.'};
 if(!lot||!Number.isInteger(index)||index<0||!['add','edit','copy','delete'].includes(action)||
    (action==='add'?index!==lot.rows.length:index>=lot.rows.length)||
    rows.length!==lot.rows.length+(add?1:remove?-1:0))return stale;
 const canvas=view.document.canvas;
 if(id!==freeYard||canvas?.landscapeEdited){
  return {state:yardUpdate(view,id,rows),index:remove?-1:add?rows.length-1:index};
 }
 const stored=canvas?.decorations??[],next=stored.slice();
 if(stored.length>lot.rows.length)return stale;
 const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
 let edits;
 function change(i,row){
  const prior=lot.rows[i];
  if(i<stored.length){
   if(!same(prior,stored[i]))return stale;
   if(!row)next.splice(i,1);
   // Rebuilding a line from its points may discard the placement marker.
   else next[i]=prior.independent?{...row,independent:true}:row;
   return;
  }
  const identity=lot.origins?.[i];
  if(!identity)return {error:'Cannot identify this automatic decoration safely. No changes were made.'};
  const {source,origin}=identity;
  edits??=new Map((canvas?.decorationEdits??[]).map(edit=>[edit.source,edit]));
  const old=edits.get(source);
  if(old&&(old.origin!==origin||!same(old.replacement,prior)))return stale;
  edits.set(source,row?{source,origin,replacement:row}:{source,origin});
 }
 if(remove){
  const failure=change(index,null);
  if(failure)return failure;
 }else{
  for(let i=0;i<lot.rows.length;i++){
   if(same(rows[i],lot.rows[i]))continue;
   const failure=change(i,rows[i]);
   if(failure)return failure;
  }
  if(add){
   const row=rows.at(-1);
   const mark=canvas?.decorationDensity!==undefined&&!['oak','spruce','shrub'].includes(row.kind);
   next.push(mark?{...row,independent:true}:row);
  }
 }
 const state=yardUpdate(view,id,next,true);
 if(edits)state.decorationEdits=[...edits.values()];
 return {state,index:remove?-1:add?stored.length:index,source:action==='edit'?lot.origins?.[index]?.source:undefined};
}
