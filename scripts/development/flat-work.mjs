// Independent Batch 07 expectations for the fixed, flat 2,048-building
// fixtures. Only a full land edit uses the accepted record count. Preserve
// the earlier spent-work ceilings even where the available budget grew.
import assert from 'node:assert/strict';

export function checkFlatWork(work,records){
 const limit=flatReviewLimit(records);
 assert(Number.isSafeInteger(limit)&&limit>=2000000&&limit<=8000000);
 for(const [key,factor] of [['review',1],['apply',2]]){
  const w=work[key];
  assert.equal(w.success,true);
  assert.equal(w.limit,factor*limit);
  assert(Number.isSafeInteger(w.spent)&&w.spent>=0&&w.spent<=factor*2000000);
 }
}

// Initial split adds two records, the junction one and the road three.
// Two land creations and the functional copy precede the five tail cycles.
export function sessionLandRecords(step){
 if(step===10)return 16645;
 if(step===13)return 16646;
 return step>=20&&step%5===0?16652+(step-20)/5:null;
}

// 16,639 records initially. Capture adds one, the imports add one and
// two, and each functional placement adds four. Pose edits use the floor.
export const stampRecords=Object.freeze([16639,16640,16641,16643,16647,16651,null,null,16655,16655,null,16655]);

// In the connected and courtyard journeys, creating the vertex target
// adds one parcel. The subsequent visible insertion sees that new record.
export function playLandRecords(scene,index){
 if(scene==='sparse')return null;
 const create=scene==='connected'?12:7;
 return index===create?16639:index===create+2?16640:null;
}

export function flatReviewLimit(records){
 return records===null?2000000:160*records;
}

// Capture adds a definition and resource. The painted import and each
// placement add two and four records respectively. Reimport adds two,
// followed by removal of the unused definition and its resource.
export const imageryRecords=Object.freeze([
 16639,16639,16639,16641,16643,16647,16651,null,null,16651,16651,
 null,null,16651,16651,16651,16653,16652
]);

export function checkFlatProof(proof,records){
 checkFlatWork(proof,records);
 const w=proof.independent;
 assert.equal(w.success,true);
 assert.equal(w.limit,6000000);
 assert(Number.isSafeInteger(w.spent)&&w.spent>=0&&w.spent<=6000000);
}
