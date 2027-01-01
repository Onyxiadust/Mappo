// selection · lookup · nwMountPreview
import {
  host,
} from "mappo:context";
import {
  nwAuthIndex, nwCreateStructureMeter, nwInspectEntity,
} from "mappo:native";
import {
  nwAuthorityFromIndex,
} from "./authority.js";

export const selectionLookups=new WeakMap();

export function lookupForView(view){
  let row=selectionLookups.get(view);
  if(!row){
   const world=view.document.project.world,byId=new Map(),links=new Map();
   for(const e of world.entities)byId.set(e.id,e);
   function link(id,r){
    let list=links.get(id);if(!list)links.set(id,list=[]);
    list.push(r);
   }
   for(const r of world.relations){
    link(r.sourceId,r);
    if(r.targetId!==r.sourceId)link(r.targetId,r);
   }
   row={world,byId,links};selectionLookups.set(view,row);
  }
  return row;
 }

export function editorAuthority(view,m=nwCreateStructureMeter()){
  const lookup=lookupForView(view),w=lookup.world;
  if(!lookup.authority)lookup.authority=nwAuthIndex(w,m);
  else{
   // Charge the same lookup cost, and never retain a prior query's meter.
   const n=w.entities.length+w.relations.length+w.policies.rules.length+w.policies.locks.length;
   if(n)m.spend(n);
  }
  return nwAuthorityFromIndex(lookup.authority,m);
 }

export function editorInspection(view,id){
  const {world,byId,links}=lookupForView(view),entity=byId.get(id);
  if(!entity)return null;
  return nwInspectEntity({world:{entities:[entity],relations:links.get(id)||[],policies:world.policies}},id);
 }

export function adminExisting(view=host.view()){return lookupForView(view).byId;}
