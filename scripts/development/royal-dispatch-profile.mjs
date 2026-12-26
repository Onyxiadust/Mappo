// Actions-only diagnostic. Measure exclusive synchronous spans. A native
// law clock per geometric primitive would dominate these measurements.
export function rdProfile(worker,one){
 const names=['nwHostFreeze','nwHistoryStorage','nwReviewConnectivity','nwCanonicalWorldBytes','nwHostWaterDocument','nwValidateStructure','nwCreateResearchCanonicalScribe','nwRenderPlan','prepareJurisdiction','rdDocumentPatch','rdChanges'];
 const stages=['review-candidate','review-proof','apply-reconstruction','apply-proof','coordinator-candidate','coordinator-proof','history-packing','full-law','full-geometry','preparation-geometry-guardian','preparation-relationship-district','seal-authentication','research-local-candidate','relationship-inventory','relationship-endpoints','relationship-connectivity','relationship-consumers','relationship-bounds'];
 const marker='function accelerationClock(kind,m,run){';
 worker=one(worker,marker,`let rdRows={},rdFrame;
 const rdStages=new Set(${JSON.stringify(stages)});
 function rdSpan(key,fn){
  const parent=rdFrame,row=rdRows[key]??={ms:0,calls:0,inclusive:0};
  const frame=rdFrame={child:0},start=performance.now();
  try{return fn();}finally{
   const ms=performance.now()-start;rdFrame=parent;
   if(parent)parent.child+=ms;
   row.calls++;row.inclusive+=ms;row.ms+=ms-frame.child;
  }
 }
 ${marker}if(rdStages.has(kind))return rdSpan(kind,run);`);
 worker=one(worker,'nwHostFreeze(x,known);','rdBody_nwHostFreeze(x,known);');
 for(const name of names){
  worker=one(worker,'function '+name+'(',`function ${name}(...args){return rdSpan('${name}',()=>rdBody_${name}(...args));}
 function rdBody_${name}(`);
 }
 worker=one(worker,'const costs={};','const costs={};rdRows={};');
 return one(worker,'metrics:rdMetrics,ms:','metrics:{...rdMetrics,spans:rdRows,costs},ms:');
}
