// The original archive must pass the native reader before tree placement.
// Verify the converted copy with the same admission checks before publication.
import {accepted, admissionProof, editorQualifiedProfile} from "mappo:context";
import {
  NW_ARCHIVE_LIMITS, nwCreateStructureMeter, nwDecodeNativeDocument, nwEncodeNativeDocument,
  nwPhysicalEditMeter, nwCanonicalWorldBytes, nwEncodeCityPaletteValue, nwHostWaterDocument, nwHostFreeze, nwThemeDelta,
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
  const originalSize=admissionProof(m,()=>nwEncodeNativeDocument(original,m)).length;
  // Replay uses already admitted states. A live edit passes the positions
  // from its own distribution, separately derived for Review and Apply.
  const candidate=editorQualifiedProfile&&distribution?
   nwPlantTrees(original,distribution.instances,false,{meter:m,plantCells:distribution.plantCells}):original;
  if(candidate!==original){
   distribution.archiveGrowth=admissionProof(m,()=>nwEncodeNativeDocument(candidate,m)).length-originalSize;
   distribution.live=distribution.instances.filter(i=>i.appearance.kind!=='builtin'||i.appearance.key==='rock').length;
  }
  return nwHostFreeze(candidate,project);
 }

export function scatterHistoryEntry(before,after,m){
  // When a brush writes both domains, the existing multi-section history
  // transaction restores them together, including an absent original canvas.
  if(before.project===after.project&&before.canvas!==after.canvas){
   const delta=nwThemeDelta(before,after,m);
   return Object.freeze({themeEdit:true,before:delta.before,after:delta.after,session:accepted.session,bytes:delta.beforeBytes.length+delta.bytes.length});
  }
  const beforeBytes=nwEncodeCityPaletteValue(before.scatter??null,m),afterBytes=nwEncodeCityPaletteValue(after.scatter??null,m),physical=before.project!==after.project?nwCanonicalWorldBytes(before.project,m).length+nwCanonicalWorldBytes(after.project,m).length:0;
  return Object.freeze({scatterEdit:true,beforeScatter:before.scatter,afterScatter:after.scatter,beforeProject:before.project,afterProject:after.project,session:accepted.session,bytes:beforeBytes.length+afterBytes.length+physical});
 }
