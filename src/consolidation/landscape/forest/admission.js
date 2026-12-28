// The original archive must pass the native reader before tree placement.
// Verify the converted copy with the same admission checks before publication.
import {accepted, admissionProof, brushHistory, canvasHistoryBytes, editorQualifiedProfile, historyExact, saveCandidate} from "mappo:context";
import {
  NW_ARCHIVE_LIMITS, nwTownAdmission, nwTerrainDraftKey, nwCreateStructureMeter, nwDecodeNativeDocument, nwEncodeNativeDocument,
  nwScatterFail, nwPhysicalEditMeter, nwCanonicalWorldBytes, nwEncodeCityPaletteValue, nwHostWaterDocument, nwHostFreeze,
} from "mappo:native";
import {nwPlantTrees} from "./trees.js";
import {nwEvaluateScatter} from "./scatter.js";

export function decodeForOpen(bytes,inspectGroves=false,studioDraft=false){
  const m=editorQualifiedProfile&&bytes?.byteLength>NW_ARCHIVE_LIMITS.bytes/4?nwPhysicalEditMeter(12000000):nwCreateStructureMeter();
  // Private generation already keeps exact numeric snapshots of edges,
  // building pairs and terrain rings. Decode with the same indexed draft
  // predicates and fresh meter. No proof is shared with publication.
  const decode=()=>nwDecodeNativeDocument(bytes,m);
  const original=studioDraft&&editorQualifiedProfile&&nwTerrainDraftKey()?
   nwTownAdmission(m,decode):admissionProof(m,decode);
  // A private Studio transaction needs the original validated recipe.
  // Only the editor handoff converts the generated plants into decorations.
  if(!editorQualifiedProfile||studioDraft)return original;
  if(inspectGroves){
   // The scatter evaluator records only mixed brushes here. A consumed
   // brush already reserves every planted cell, even after a user clears
   // the tree. Prop-only archives contain no evidence of an earlier mix.
   const {scatter,project,palette}=original.document;
   if(!scatter)return original;
   const plantCells=new Map(),meter=nwCreateStructureMeter();
   const {instances}=nwEvaluateScatter(scatter,project,meter,palette,plantCells);
   const mixed=scatter.sources.some(source=>{
    const cells=plantCells.get(source.key);
    if(!cells?.size)return false;
    const hidden=new Set(source.suppressed);
    for(const id of cells){meter.spend();if(!hidden.has(id))return true;}
    return false;
   });
   if(!mixed)return original;
   // Defer planting until the user chooses it. Use the very same cells,
   // variants, transforms and reservations as a newly painted grove.
   return {prepareCopy(){
    const document=nwPlantTrees(original.document,instances,false,{meter,plantCells});
    const writer=nwPhysicalEditMeter(12000000);
    return admissionProof(writer,()=>nwEncodeNativeDocument(document,writer));
   }};
  }
  // Replacing a different document can accelerate the detached survey.
  // Retain the established clearance path on reopen to protect first zoom.
  // Identity selects a pure calculation only, after independent admission.
  const indexRims=accepted?.document.documentId!==original.document.documentId;
  const document=nwPlantTrees(original.document,null,false,{opening:true,indexRims});
  if(document===original.document)return original;
  const meter=nwPhysicalEditMeter(12000000);
  admissionProof(meter,()=>nwEncodeNativeDocument(document,meter));
  return {...original,document};
 }

// A painted forest is a placement operation, just like Studio generation.
// Validate the request before deriving any rows. Never publish a partial grove.
export function scatterDocument(base,state,project,m,distribution=null){
  const {scatter:prior,...rest}=base;
  // A blue spruce is 3.6 m across at Decor scale 1. Its largest saved
  // radius is 3.6 * 3 / 2 = 5.4 m, or 2.7 times the 2 m brush radius.
  // Leave historical sources readable, including their consumed cells.
  if(editorQualifiedProfile&&distribution){
   for(const s of state.sources){
    if(!s.variants.some(v=>v.appearance.kind==='builtin'&&v.appearance.key==='pine'&&v.scale.max>2.7))continue;
    const old=prior?.sources.find(o=>o.key===s.key);
    if(!old||!historyExact(old,s,m))
     nwScatterFail('Blue spruce scale cannot exceed 2.7× (5.4 m radius). Reduce the scale before reviewing.');
   }
  }
  const original=nwHostWaterDocument(state?.sources.length?{...rest,scatter:state}:rest,project,m);
  // The request has already passed nwEvaluateScatter in this phase. The
  // temporary source is never published or written to the portable file.
  // Replay uses already admitted states. A live edit passes the positions
  // from its own distribution, separately derived for Review and Apply.
  const candidate=editorQualifiedProfile&&distribution?
   nwPlantTrees(original,distribution.instances,false,{meter:m,plantCells:distribution.plantCells}):original;
  const {checkedCanvas}=admissionProof(m,()=>nwEncodeNativeDocument(saveCandidate(candidate),m,true));
  if(distribution)distribution.canvasSummary=checkedCanvas?.summary;
  if(candidate!==original){
   if(candidate.canvas!==base.canvas){
    const fieldBytes=',"canvas":'.length;
    const before=base.canvas?canvasHistoryBytes(base.canvas,m).length+fieldBytes:0;
    const after=checkedCanvas?checkedCanvas.summary.canonicalBytes+fieldBytes:0;
    distribution.archiveGrowth=after-before;
    if(checkedCanvas)candidate.canvas=checkedCanvas.state;
   }
   distribution.live=distribution.instances.filter(i=>i.appearance.kind!=='builtin'||i.appearance.key==='rock').length;
  }
  return nwHostFreeze(candidate,project);
 }

export function scatterHistoryEntry(before,after,m){
  // When a brush writes both domains, the existing multi-section history
  // transaction restores them together, including an absent original canvas.
  if(before.project===after.project&&before.canvas!==after.canvas)return brushHistory(before,after,m);
  const beforeBytes=nwEncodeCityPaletteValue(before.scatter??null,m),afterBytes=nwEncodeCityPaletteValue(after.scatter??null,m),physical=before.project!==after.project?nwCanonicalWorldBytes(before.project,m).length+nwCanonicalWorldBytes(after.project,m).length:0;
  return Object.freeze({scatterEdit:true,beforeScatter:before.scatter,afterScatter:after.scatter,beforeProject:before.project,afterProject:after.project,session:accepted.session,bytes:beforeBytes.length+afterBytes.length+physical});
 }
