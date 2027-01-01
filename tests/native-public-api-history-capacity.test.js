// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Memory and Momentum batch2:32 functional copies and every Undo/Redo fit unchanged budgets in both1024 layouts',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=70000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);
  const states=[h.view().document.project],source=states[0].world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),ids=new Set([...states[0].world.entities,...states[0].world.relations].map(e=>e.id)),rows=[];
  for(let i=0;i<32;i++){
   const tile=Math.floor(i/3),q={...input.requests.copy,dx:input.requests.copy.dx+(i%3)*24+(tile%columns)*200,dy:Math.floor(tile/columns)*64},base=h.view(),r=h.previewReplication(q);
   assert.equal(h.view(),base);const start=performance.now(),after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   assert.equal(r.effects.length,5);assert(r.effects.every(e=>e.action==='create'&&!ids.has(e.id)));for(const e of r.effects)ids.add(e.id);
   assert.deepEqual(after.document.project.world.entities.find(e=>e.id===source.id),source);assert.equal(h.history().undo,i+1);assert(h.history().bytes<=16*1024*1024);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert(work.review.success&&work.apply.success);
   states.push(after.document.project);rows.push({copy:i+1,applyMs:performance.now()-start,reviewWork:work.review.spent,applyWork:work.apply.spent,bytes:h.history().bytes});
  }
  const final=states.at(-1),bytes=canonical(final),saved=h.save();assert.deepEqual(canonical(decodeUnitedAdmission(saved,nwCreateStructureMeter(),'grid').document.project),bytes);
  const allocation=final.world.allocation,adjusted=p=>({...p,world:{...p.world,allocation}}),replay=[];
  for(let i=31;i>=0;i--){assert.deepEqual(h.undo().document.project,adjusted(states[i]));assert(h.historyWork().success);assert(h.historyWork().spent<=4000000);replay.push(h.historyWork().spent);}
  assert.equal(h.history().undo,0);assert.equal(h.history().redo,32);assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  for(let i=1;i<=32;i++){assert.deepEqual(h.redo().document.project,adjusted(states[i]));assert(h.historyWork().success);assert(h.historyWork().spent<=4000000);replay.push(h.historyWork().spent);}
  assert.deepEqual(canonical(h.view().document.project),bytes);assert.equal(h.history().undo,32);assert.equal(h.history().limit,32);assert.equal(h.history().byteLimit,16777216);
  console.log('ROYAL_MEMORY_32 '+JSON.stringify({columns,initialBuildings:1024,copies:32,history:h.history(),maxReplayWork:Math.max(...replay),rows}));
 }
});

async function rs10HostInputs(tiles){
 const {buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs');
 const {nwCreateEditorHost:create}=await import('../src/native/engine/preview-host.js');
 const doc=buildUnitedCityDocument(tiles,{capacityAudit:true}).document;
 const b=doc.project.world.entities.find(x=>x.kind==='building');
 assert.equal(b.payload.functionalClass,'access-required');
 return {create,bytes:Buffer.from(JSON.stringify(doc)),q:{targetId:b.id,dx:0,dy:1}};
}

for(const tiles of [16,64,256])test('RS-10 direct and coordinated preserve the same served path at '+tiles*8+' buildings',async()=>{
 const {create,bytes,q}=await rs10HostInputs(tiles);
 const read=h=>h.view().document.project.world;
 const pathId=q.targetId.replace(/:72$/,':73');
 const effects=[{id:q.targetId,kind:'building',action:'translate'},{id:pathId,kind:'accessPath',action:'reshape'}];
 for(const direct of [true,false]){
  const h=create();
  h.open(bytes);
  const before=h.view(),world=read(h);
  const preview=()=>direct?h.previewMove(q):h.previewCoordinated({...q,allowClearance:false,allowReconstruction:false});
  const first=preview(),setup=h.preparationWork(),cold=h.attemptWork();
  assert.deepEqual(first.effects,effects);
  if(direct)assert.deepEqual(first.intent,q);
  else assert.equal(first.strategy,'direct');
  assert.equal(h.view(),before);
  assert.ok(cold.indexReview&&cold.review.spent<=2_000_000);
  assert.ok(setup.success&&setup.spent<=6_000_000);
  assert.equal(setup.revision,before.revision);
  h.cancelMove();
  const r=preview();
  assert.equal(h.preparationWork(),setup);
  assert.deepEqual(r.effects,effects);
  h.applyMove(r,r.effects.map(e=>e.id));
  assert.ok(h.attemptWork().apply.spent<=4_000_000);
  const after=read(h);
  assert.deepEqual(after.relations,world.relations);
  for(const id of [q.targetId,pathId]){
   const expected=structuredClone(world.entities.find(e=>e.id===id));
   if(id===q.targetId)expected.geometry.transform.y++;
   else expected.geometry.points[0].y++;
   assert.deepEqual(after.entities.find(e=>e.id===id),expected);
  }
 }
});

test('RS-10 direct matches scan refusals, never repairs, and binds consent to the accepted world',async()=>{
 const {create,bytes,q}=await rs10HostInputs(1);
 const h=create(),scan=create({geometryMode:'scan'});
 h.open(bytes);
 scan.open(bytes);
 const base=h.view(),east={...q,dx:1,dy:0};
 for(const [move,code] of [[east,'RELATIONSHIP_CONFLICT'],[{...q,dy:-6},'GEOMETRIC_CONFLICT'],[{...q,dx:22,dy:2},'GEOMETRIC_CONFLICT']]){
  let refusal;
  assert.throws(()=>scan.previewMove(move),e=>{refusal=e.diagnostic;return refusal.code===code;});
  assert.throws(()=>h.previewMove(move),e=>{assert.deepEqual(e.diagnostic,refusal);return true;});
  assert.equal(h.view(),base);
 }
 const r=h.previewMove(q),ids=r.effects.map(e=>e.id);
 assert.deepEqual(r.effects,scan.previewMove(q).effects);
 assert.throws(()=>h.applyMove(r,[...ids].reverse()),e=>e.diagnostic.code==='CONSENT_REQUIRED');
 assert.equal(h.view(),base);
 const stale=h.previewMove(q),setup=h.preparationWork();
 h.cancelMove();
 const repair=h.previewCoordinated({...east,allowClearance:false,allowReconstruction:false});
 assert.equal(repair.strategy,'access');
 h.applyMove(repair,repair.effects.map(e=>e.id));
 const intervening=h.view();
 assert.throws(()=>h.applyMove(stale,ids),e=>e.diagnostic.code==='STALE_REVIEW');
 assert.equal(h.view(),intervening);
 const next=h.previewMove(q);
 assert.notEqual(h.preparationWork(),setup);
 assert.equal(h.preparationWork().revision,intervening.revision);
 h.cancelMove();
 const other=JSON.parse(bytes);
 other.project.world.id='w:00000000000000000000000000000004';
 h.open(Buffer.from(JSON.stringify(other)));
 assert.equal(h.preparationWork(),null);
 assert.throws(()=>h.applyMove(next,ids),e=>e.diagnostic.code==='STALE_REVIEW');
 const fresh=h.previewMove(q);
 assert.equal(h.preparationWork().revision,h.view().revision);
 h.applyMove(fresh,ids);
 const moved=h.view().document.project.world;
 assert.equal(moved.id,other.project.world.id);
 assert.deepEqual(moved.entities.find(x=>x.id===q.targetId).geometry.transform,{x:10,y:9,z:0,rotation:0});
});

test('RS-10 direct matches full scan across every served building in a tile',async()=>{
 const {create,bytes}=await rs10HostInputs(1);
 const hosts=[create({geometryMode:'scan'}),create()];
 for(const h of hosts)h.open(bytes);
 const moves=[[0,1],[0,-1],[1,0],[1,2],[0,-6],[0,28],[20,0],[22,2],[0,-15],[-16,0],[-19,-3],[0,18],[0,-4],[0,6]];
 const counts={accepted:0,RELATIONSHIP_CONFLICT:0,GEOMETRIC_CONFLICT:0};
 for(const b of JSON.parse(bytes).project.world.entities.filter(e=>e.kind==='building')){
  for(const [dx,dy] of moves){
   const q={targetId:b.id,dx,dy};
   const [expected,actual]=hosts.map(h=>{
    const before=h.view();
    try{
     const {effects,intent}=h.previewMove(q);
     h.cancelMove();
     return {effects,intent};
    }catch(error){
     if(!error.diagnostic)throw error;
     return error.diagnostic;
    }finally{assert.equal(h.view(),before);}
   });
   assert.deepEqual(actual,expected,JSON.stringify(q));
   counts[expected.code??'accepted']++;
  }
 }
 assert.deepEqual(counts,{accepted:46,RELATIONSHIP_CONFLICT:31,GEOMETRIC_CONFLICT:35});
});
