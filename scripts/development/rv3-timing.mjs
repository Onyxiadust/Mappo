// Synchronous calls only. A parent loses the entire child's interval even
// when the child throws. Generator construction is not a stage timer.
import assert from 'node:assert/strict';
const targets={
 'mountains':'nwMountainBands nwBuildLandscape','waterways':'nwWaterways',
 'settlement-plan':'nwPlanSettlements','regional-highways':'nwRegionalHighways',
 'preview-generation':'nwRegionalTownDraft nwTownDocument nwAttachTown nwAdmitTown nwWorldClimb nwFitRegionalFrontage',
 'local-streets':'nwLocalStreets nwNeighborhood','street-parcels':'nwStreetParcels nwStreetLots',
 'mountain-roads':'nwMountainRoads','terraces':'nwSettleShelves','land-survey':'nwMicroSurvey',
 'upper-architecture':'nwUpperArchitecture','wild-country':'nwWildCountry nwWildSurvey',
 'engine/world-geometry':'nwValidateGeometry','engine/world-relationships':'nwValidateRelationships',
 'engine/world-structure':'nwValidateStructure','engine/world-scatter':'nwEvaluateScatter',
 'engine/world-archive':'nwEncodeNativeDocument nwDecodeNativeDocument nwArchiveWrite nwArchiveParse',
 'engine/preview-renderer':'nwRenderPlan'
};
const nested={
 'mountain-roads':['search','commit'],'generation-foundation':['admit'],'engine/preview-host':['stage']
};
let rows,parent;
export function reset(){assert(!parent);rows={};}
reset();
globalThis.__rv307=(key,fn)=>function(...args){
 const caller=parent;
 const row=rows[key]??={calls:0,throws:0,total:0,self:0,parents:{}};
 const from=caller?.key??'root';
 row.calls++;
 const edge=row.parents[from]??={calls:0,ms:0};
 edge.calls++;
 const frame=parent={key,children:0},t=performance.now();
 try{return fn.apply(this,args);}
 catch(error){row.throws++;throw error;}
 finally{
  const dt=performance.now()-t;
  row.total+=dt;row.self+=dt-frame.children;edge.ms+=dt;
  if(caller)caller.children+=dt;
  parent=caller;
 }
};
export function finish(ms){
 assert(!parent);
 const remainder=ms-Object.values(rows).reduce((s,r)=>s+r.self,0);
 assert(remainder>=-0.001&&Object.values(rows).every(r=>r.self>=-0.001));
 return {rows,remainder};
}
export function instrument(file,source){
 for(const fn of nested[file]??[]){
  const token='function '+fn+'(';
  assert.equal(source.split(token).length,2,fn);
  source=source.replace(token,'const '+fn+'=globalThis.__rv307("'+fn+'",rv307_'+fn+');\n function rv307_'+fn+'(');
 }
 for(const fn of targets[file]?.split(' ')??[]){
  assert(source.includes('function '+fn+'('),fn);
  source+='\n'+fn+'=globalThis.__rv307("'+fn+'",'+fn+');';
 }
 return source;
}
