// Each stored side still receives fresh indexes, canonical bytes and law.
import {nwTerrainModel} from "../terrain/preparation.js";
import {
  base, editorQualifiedProfile, historyScopes, m, researchHistoryGrid,
  researchHistoryIndex, researchHistoryLocality,
} from "mappo:context";
import {
  nwCreateGeometryIndexContext, nwOpenGeometryReview, nwResetGeometryIndexContext,
  nwWithResearchRelationshipGrid,
} from "mappo:native";

export function historyProof(kind,run,indexed=true){
 const before=m.snapshot().spent;
 let token=null,scope=null,passed=false;
 try{
  if(editorQualifiedProfile&&indexed)nwTerrainModel.replayMeter(m);
  if(researchHistoryIndex&&indexed){
   token=nwCreateGeometryIndexContext();
   scope=nwOpenGeometryReview(m,token,{localBase:researchHistoryLocality?base.document.project:null});
  }
  const result=researchHistoryGrid&&indexed?nwWithResearchRelationshipGrid(m,run):run();
  passed=true;
  return result;
 }finally{
  scope?.close();
  if(token)nwResetGeometryIndexContext(token);
  historyScopes.push({kind,success:passed,work:m.snapshot().spent-before,index:scope?.stats()??null});
 }
}
