// The original archive must pass the native reader before tree placement.
// Verify the converted copy with the same admission checks before publication.
import {accepted, admissionProof, brushHistory, canvasHistoryBytes, editorQualifiedProfile, saveCandidate} from "mappo:context";
import {
  NW_ARCHIVE_LIMITS, nwCreateStructureMeter, nwDecodeNativeDocument, nwEncodeNativeDocument,
  nwPhysicalEditMeter, nwCanonicalWorldBytes, nwEncodeCityPaletteValue, nwHostWaterDocument, nwHostFreeze,
} from "mappo:native";
import {nwPlantTrees} from "./trees.js";

export function decodeForOpen(bytes){
  const m=editorQualifiedProfile&&bytes?.byteLength>NW_ARCHIVE_LIMITS.bytes/4?nwPhysicalEditMeter(12000000):nwCreateStructureMeter();
  const original=admissionProof(m,()=>nwDecodeNativeDocument(bytes,m));
  if(!editorQualifiedProfile)return original;
  const document=nwPlantTrees(original.document,null,false,{opening:true});
  if(document===original.document)return original;
  const meter=nwPhysicalEditMeter(12000000);
  admissionProof(meter,()=>nwEncodeNativeDocument(document,meter));
  return {...original,document};
 }

// A painted forest is a placement operation, just like Studio generation.
// Validate the request before deriving any rows. Never publish a partial grove.
export function scatterDocument(base,state,project,m,distribution=null){
  const {scatter:prior,...rest}=base;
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
