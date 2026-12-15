// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('public world API provides detached deeply frozen data and explicit versions',()=>{
 const {host,api}=fixture(),p=api.world.getEntities('parcel')[0],snapshot=api.world.getSnapshot();
 assert.equal(api.apiVersion,'0.75.0');assert.equal(api.diagnosticVersion,1);assert(api.capabilities.includes('edit.structuredDiagnostics'));assert(Object.isFrozen(api.diagnosticCodes));assert(api.diagnosticCodes.includes('NO_VERIFIED_CANDIDATE'));assert.equal(api.schemaVersion,12);
 assert(Object.isFrozen(api)&&Object.isFrozen(api.world)&&Object.isFrozen(api.capabilities));
 assert.notEqual(snapshot.project,host.view().document.project);
 assert(Object.isFrozen(p.geometry.polygons[0].outer[0]));
 assert.throws(()=>{p.geometry.polygons[0].outer[0].x+=1;},TypeError);
 assert.deepEqual(api.world.getEntity(p.id),p);assert.equal(api.world.getEntity('missing'),null);
 assert.throws(()=>api.world.getEntities('unsupported'),/unknown entity kind/);
 assert.equal(typeof api.edit.apply,'function');
});

test('public preview forwards only normalized movement intent, returns detached summary and never commits',()=>{
 const {host,api,review}=fixture(),p=api.world.getEntities('parcel')[0],before=host.view();
 const r=api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0,extra:'ignored'});
 assert.equal(r.requiresConsent,true);assert.equal(r.strategy,'direct');assert.equal(r.baseRevision,before.revision);
 assert.equal(r.intent.allowClearance,false);assert(!Object.hasOwn(r.intent,'extra'));
 assert(Object.isFrozen(r.effects));assert.equal(host.view(),before);assert.notEqual(r,review());
 assert.throws(()=>api.edit.preview({operation:'retire',targetId:p.id,dx:1,dy:0}),/invalid request fields/);
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0,allowClearance:'true'}),/invalid allowClearance/);
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0,allowReconstruction:true}),/requires clearance/);
 host.cancelMove();assert.throws(()=>host.applyMove(review(),r.effects.map(e=>e.id)),/Stale/);
});

test('events are immutable asynchronous notices, unsubscribe is honored and listeners are bounded',async()=>{
 const {api,publish,host}=fixture(),received=[];
 const off=api.events.on('worldChanged',e=>received.push(e));
 publish('generate');assert.equal(received.length,0);await Promise.resolve();
 assert.equal(received.length,1);assert(Object.isFrozen(received[0]));
 assert.equal(received[0].revision,host.view().revision);
 publish('undo');off();await Promise.resolve();assert.equal(received.length,1);
 const offs=Array.from({length:64},()=>api.events.on('worldChanged',()=>{}));
 assert.throws(()=>api.events.on('worldChanged',()=>{}),/listener limit/);offs.forEach(f=>f());
 assert.throws(()=>api.events.on('invalid',()=>{}),/unsupported event/);
});

test('public API offers road and junction lifecycle through the same nonmutating review',()=>{
 const {host,api,review}=fixture(),before=host.view();
 const r=api.edit.preview({operation:'junction-create',x:170,y:44,extra:'ignored'});
 assert.equal(r.requiresConsent,true);assert.equal(r.intent.operation,'junction-create');assert.equal(r.effects[0].kind,'junction');assert.equal(host.view(),before);
 assert(!Object.hasOwn(r.intent,'extra'));assert(api.capabilities.includes('edit.junctionLifecycle'));
 const p=host.applyMove(review(),r.effects.map(e=>e.id)).document.project,id=r.effects[0].id;
 const retire=api.edit.preview({operation:'junction-retire',targetId:id});
 assert.equal(retire.effects[0].action,'retire');assert.equal(host.view().document.project,p);
});

test('public road split submits normalized consent-bound lifecycle intent',()=>{
 const {host,api,review}=fixture(),before=host.view(),road=api.world.getEntities('road').find(e=>before.document.project.world.relations.some(x=>x.kind==='connection'&&x.targetId===e.id));
 const r=api.edit.preview({operation:'road-split',targetId:road.id,distance:24,extra:'ignored'});
 assert.equal(host.view(),before);assert(r.requiresConsent);assert(api.capabilities.includes('edit.roadSplit'));
 assert(!Object.hasOwn(r.intent,'extra'));assert.equal(r.intent.distance,24);assert(Object.isFrozen(r.effects));
 const p=host.applyMove(review(),r.effects.map(e=>e.id)).document.project;
 assert.equal(p.world.entities.length,before.document.project.world.entities.length+2);
});

test('group API canonicalizes intent, exposes only immutable review summary and requires host consent',async()=>{
 const {host,api,review,publish}=fixture(),before=host.view(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id),notices=[];
 const off=api.events.on('worldChanged',e=>notices.push(e));
 assert(api.capabilities.includes('edit.groupTranslate'));
 const r=api.edit.preview({operation:'group-translate',targetIds:[...ids].reverse(),dx:1,dy:2});
 assert.deepEqual(r.intent.targetIds,[...ids].sort());assert.equal(r.allowClearance,false);assert.equal(r.strategy,'direct');assert(r.requiresConsent);
 assert(Object.isFrozen(r)&&Object.isFrozen(r.intent.targetIds)&&Object.isFrozen(r.effects));assert.notEqual(r,review());
 assert.equal(r.plan,undefined);assert.equal(r.groupReassignments,undefined);assert.equal(typeof api.edit.apply,'function');
 assert.equal(host.view(),before);assert.equal(host.history().undo,0);await Promise.resolve();assert.equal(notices.length,0);
 host.applyMove(review(),r.effects.map(e=>e.id));publish('apply');await Promise.resolve();
 assert.equal(notices.length,1);assert.equal(host.history().undo,1);assert.equal(host.view().revision,before.revision+1);off();
});

test('group API rejects malformed or unsupported intent without dispatch or mutation',()=>{
 const {host,api}=fixture(),before=host.view(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id),q={operation:'group-translate',targetIds:ids,dx:1,dy:0};
 const malformed=[{...q,targetIds:[ids[0],ids[0]]},{...q,targetIds:[ids[0]]},{...q,dx:Infinity},{...q,dx:0},{...q,allowClearance:'true'},{...q,allowReconstruction:true},{...q,targetId:ids[0]},{...q,unknown:true},{...q,targetIds:[ids[0],'missing']}];
 for(const value of malformed){assert.throws(()=>api.edit.preview(value));assert.equal(host.view(),before);assert.equal(host.history().undo,0);}
 const accessor={...q};Object.defineProperty(accessor,'allowClearance',{enumerable:true,get(){throw Error('getter executed');}});
 assert.throws(()=>api.edit.preview(accessor),/unsupported group request field/);
 assert.throws(()=>api.edit.preview({...q,targetIds:[ids[0],api.world.getEntities('accessPath')[0].id]}),/unsupported selected root/);
});

test('group API recovery uses existing consent-bound coordinator',()=>{
 const {host,api,review}=fixture(),before=host.view(),ids=api.world.getEntities('road').map(e=>e.id);
 const r=api.edit.preview({operation:'group-translate',targetIds:ids,dx:0,dy:1,allowClearance:true});
 assert.equal(r.strategy,'same-provider');assert.equal(r.allowClearance,true);assert(r.effects.some(e=>e.kind==='accessPath'));assert.equal(host.view(),before);
 host.cancelMove();assert.throws(()=>host.applyMove(review(),r.effects.map(e=>e.id)),/Stale/);
});

test('API commits exact reviewed group and exposes bounded receipt, history and one notice per operation',async()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),notices=[];
 const off=api.events.on('worldChanged',e=>notices.push(e));
 const q=apiGroup(api,2,1),r=api.edit.preview(q);
 assert.equal(typeof r.reviewId,'string');assert.deepEqual(api.world.getSnapshot(),base);assert.equal(api.edit.history().undo,0);
 const receipt=api.edit.apply(r.reviewId,apiApprove(r)),after=api.world.getSnapshot();
 assert.equal(receipt.baseRevision,base.revision);assert.equal(receipt.revision,base.revision+1);assert.equal(receipt.reason,'apply');
 assert.deepEqual(receipt.effects,r.effects);assert(Object.isFrozen(receipt)&&Object.isFrozen(receipt.history)&&Object.isFrozen(receipt.work));
 assert.equal(receipt.work.review.limit,2000000);assert.equal(receipt.work.apply.limit,4000000);assert(receipt.work.apply.success);
 const expected=structuredClone(base.project);
 for(const e of expected.world.entities)if(q.targetIds.includes(e.id))for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes])for(const p of ring){p.x+=2;p.y+=1;}
 assert.deepEqual(after.project,expected);assert.equal(api.edit.history().undo,1);
 assert.throws(()=>api.edit.apply(r.reviewId,apiApprove(r)),/stale or unknown/);
 assert.equal(api.edit.undo().reason,'undo');assert.deepEqual(api.world.getSnapshot().project,base.project);assert.equal(api.edit.history().redo,1);
 assert.equal(api.edit.redo().reason,'redo');assert.deepEqual(api.world.getSnapshot().project,after.project);
 await Promise.resolve();assert.deepEqual(notices.map(e=>e.reason),['apply','undo','redo']);off();
 assert.equal(host.history().undo,1);
});

test('API rejects incomplete, reordered, sparse, forged and accessor-based consent without modifying the city',()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),r=api.edit.preview(apiGroup(api)),ids=apiApprove(r);
 const sparse=new Array(ids.length),accessor=[...ids];Object.defineProperty(accessor,'0',{enumerable:true,get(){throw Error('getter executed');}});
 for(const wrong of [undefined,[],ids.slice(1),[...ids].reverse(),[...ids,'extra'],sparse,accessor]){
  assert.throws(()=>api.edit.apply(r.reviewId,wrong),/exact affected-record consent/);
  assert.deepEqual(api.world.getSnapshot(),before);assert.equal(api.edit.history().undo,0);
 }
 assert.throws(()=>api.edit.apply({...r},ids),/stale or unknown/);
 assert.throws(()=>api.edit.apply('forged',ids),/stale or unknown/);
 assert.equal(api.edit.apply(r.reviewId,ids).revision,before.revision+1);
});

test('API review identities are single-use, superseded by newer review or invalidated by host state changes',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),q=apiGroup(api),r=api.edit.preview(q),s=api.edit.preview(q);
 assert.notEqual(r.reviewId,s.reviewId);
 assert.throws(()=>api.edit.apply(r.reviewId,apiApprove(r)),/stale or unknown/);
 assert.throws(()=>api.edit.cancel(r.reviewId),/stale or unknown/);
 assert.equal(api.edit.cancel(s.reviewId).canceled,true);
 assert.throws(()=>api.edit.apply(s.reviewId,apiApprove(s)),/stale or unknown/);
 const t=api.edit.preview(q);host.cancelMove();assert.throws(()=>api.edit.apply(t.reviewId,apiApprove(t)),/stale or unknown/);
 const u=api.edit.preview(q);host.previewCoordinated({targetId:q.targetIds[0],dx:1,dy:0,allowClearance:false});assert.throws(()=>api.edit.cancel(u.reviewId),/stale or unknown/);
 assert.deepEqual(api.world.getSnapshot(),base);assert.equal(api.edit.history().undo,0);
 const w=api.edit.preview(q);host.generate({preset:'small',seed:42,name:'Different world'});
 assert.throws(()=>api.edit.apply(w.reviewId,apiApprove(w)),/stale or unknown/);assert.equal(api.edit.history().undo,0);
});

test('API requires exact consent for destructive effects, commits recovery and restores retired records by undo',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),[a,b]=api.world.getEntities('building').filter(e=>e.geometry.transform.y>0),parcel=api.world.getEntities('parcel')[0];
 const q={operation:'group-translate',targetIds:[a.id,parcel.id],dx:b.geometry.transform.x-a.geometry.transform.x,dy:b.geometry.transform.y-a.geometry.transform.y};
 assert.throws(()=>api.edit.preview(q),/no group candidate/);
 const r=api.edit.preview({...q,allowClearance:true});
 assert(r.strategy.startsWith('clearance-'));assert(r.effects.some(e=>e.id===b.id&&e.action==='retire'));
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.filter(e=>e.action!=='retire').map(e=>e.id)),/exact affected-record consent/);
 assert.deepEqual(api.world.getSnapshot(),base);
 api.edit.apply(r.reviewId,apiApprove(r));assert.equal(api.world.getEntity(b.id),null);assert(api.world.getEntity(a.id));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);assert.equal(host.history().redo,1);
});

test('API single-object and road lifecycle commitment use identical reviewed host semantics',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0];
 const move=api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0});api.edit.apply(move.reviewId,apiApprove(move));
 assert.equal(api.world.getEntity(p.id).geometry.polygons[0].outer[0].x,p.geometry.polygons[0].outer[0].x+1);
 const create=api.edit.preview({operation:'junction-create',x:170,y:44});
 api.edit.apply(create.reviewId,apiApprove(create));const id=create.effects[0].id;assert(api.world.getEntity(id));
 const allocation=api.world.getSnapshot().project.world.allocation;
 assert.notDeepEqual(allocation,base.project.world.allocation);
 assert.equal(api.edit.history().undo,2);api.edit.undo();assert.equal(api.world.getEntity(id),null);api.edit.undo();
 const restored=api.world.getSnapshot().project;
 assert.deepEqual(restored.world.allocation,allocation);
 assert.deepEqual(restored,{...base.project,world:{...base.project.world,allocation}});
});

test('public API deterministic generation and reset replace only with explicit consent and fresh identities',async()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),q={preset:'small',seed:42,name:'Tournament',replace:true};
 for(const bad of [{...q,replace:false},{...q,seed:-1},{...q,preset:'unknown'},{...q,extra:true}])assert.throws(()=>api.world.generate(bad));
 assert.throws(()=>api.world.reset({replace:true}),/no API generation/);
 assert.deepEqual(api.world.getSnapshot(),before);
 const notices=[],off=api.events.on('worldChanged',e=>notices.push(e.reason));
 const gen=api.world.generate(q),base=api.world.getSnapshot(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id);
 assert.equal(gen.revision,before.revision+1);assert.equal(gen.reason,'generate');assert.equal(gen.history.undo,0);assert.notEqual(base.project.world.id,before.project.world.id);
 const r=api.edit.preview({operation:'group-translate',targetIds:ids,dx:2,dy:0});api.edit.apply(r.reviewId,apiApprove(r));
 const next=api.edit.preview({operation:'group-translate',targetIds:ids,dx:1,dy:0});
 assert.throws(()=>api.world.reset({replace:false}),/explicit world replacement/);
 const reset=api.world.reset({replace:true}),restored=api.world.getSnapshot();
 assert.equal(reset.history.undo,0);assert.equal(reset.history.redo,0);assert.equal(api.edit.lastAttempt(),null);
 assert.notEqual(restored.project.world.id,base.project.world.id);assert.equal(api.world.getEntity(ids[0]),null);
 const shapes=p=>p.project.world.entities.map(e=>({kind:e.kind,geometry:e.geometry}));
 assert.deepEqual(shapes(restored),shapes(base));
 assert.throws(()=>api.edit.apply(next.reviewId,apiApprove(next)),/stale or unknown/);
 await Promise.resolve();assert.deepEqual(notices,['generate','apply','generate']);off();
});

test('API direct-only comparison refuses recovery while preserving same base and reports actual meter work',()=>{
 const {api}=fixture(),ids=api.world.getEntities('road').map(e=>e.id),base=api.world.getSnapshot(),q={operation:'group-translate',targetIds:ids,dx:0,dy:1};
 assert.throws(()=>api.edit.preview({...q,directOnly:true,allowClearance:true}),/direct-only/);
 assert.throws(()=>api.edit.preview({...q,directOnly:'true'}),/direct-only/);
 assert.throws(()=>api.edit.preview({...q,directOnly:true}),/no group candidate/);
 const refused=api.edit.lastAttempt();assert.equal(refused.stage,'review');assert.equal(refused.success,false);assert(refused.work.spent>0);assert.equal(refused.work.limit,2000000);assert.match(refused.message,/no group candidate/);assert.equal(refused.diagnostic.code,'NO_VERIFIED_CANDIDATE');
 assert(Object.isFrozen(refused));assert.deepEqual(api.world.getSnapshot(),base);assert.equal(api.edit.history().undo,0);
 const r=api.edit.preview(q);assert.equal(r.strategy,'same-provider');assert.equal(r.directOnly,false);assert(r.attempts.some(a=>a.strategy==='direct'&&a.result==='refused'&&a.diagnostic?.code==='MOVE_STATION_CONFLICT'));
 assert.equal(api.edit.lastAttempt().success,true);
 api.edit.apply(r.reviewId,apiApprove(r));const accepted=api.edit.lastAttempt();assert.equal(accepted.stage,'apply');assert(accepted.success);assert.equal(accepted.work.limit,4000000);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 const direct=api.edit.preview({...apiGroup(api),directOnly:true});assert.equal(direct.directOnly,true);assert.equal(direct.attempts.length,1);assert.equal(direct.strategy,'direct');api.edit.cancel(direct.reviewId);
});

test('typed API and host boundary diagnostics preserve intent, consent and accepted state',()=>{
 const {host,api,review}=fixture(),base=host.view(),q=apiGroup(api);
 const expect=(fn,code,pattern)=>assert.throws(fn,error=>error instanceof NwDiagnosticError&&nwGetDiagnostic(error).code===code&&pattern.test(error.message));
 expect(()=>api.edit.preview({...q,dx:Infinity}),'INVALID_INPUT',/invalid or zero displacement/);
 expect(()=>api.edit.preview({operation:'mirror'}),'UNSUPPORTED_CAPABILITY',/invalid translation/);
 expect(()=>api.world.generate({preset:'small',seed:42,name:'Test',replace:false}),'CONSENT_REQUIRED',/replacement required/);
 expect(()=>api.edit.preview({operation:'road-split',targetId:q.targetIds[0],distance:0}),'INVALID_INPUT',/positive split distance/);
 expect(()=>api.edit.apply('absent',[]),'STALE_REVIEW',/stale or unknown/);
 const r=api.edit.preview(q);
 expect(()=>api.edit.apply(r.reviewId,[]),'CONSENT_REQUIRED',/exact affected-record consent/);
 assert.equal(host.view(),base);assert(host.isReviewCurrent(review()));
 api.edit.cancel(r.reviewId);
 expect(()=>host.applyMove(review(),[]),'STALE_REVIEW',/Stale/);
 assert.equal(host.view(),base);assert.equal(host.history().undo,0);
});

test('real road geometry refusal carries explicit record evidence and API attempt preserves it',()=>{
 const {host,api}=fixture(),base=host.view(),junction=api.world.getEntities('junction')[0],{x,y}=junction.geometry.position;
 let diagnostic;
 assert.throws(()=>api.edit.preview({operation:'junction-create',x,y}),error=>{
  diagnostic=nwGetDiagnostic(error);return diagnostic?.code==='GEOMETRIC_CONFLICT'&&/junction already occupies coordinates/.test(error.message);
 });
 assert.deepEqual(diagnostic.affectedRecordIds,[junction.id]);
 assert(!Object.hasOwn(diagnostic,'geometryRefs'));
 const a=api.edit.lastAttempt();assert.equal(a.success,false);assert.equal(a.stage,'review');assert.deepEqual(a.diagnostic,diagnostic);
 assert(Object.isFrozen(a.diagnostic)&&Object.isFrozen(a.diagnostic.affectedRecordIds));assert(a.work.spent>0);
 assert.equal(host.view(),base);assert.equal(host.history().undo,0);
});

test('unconverted or unexpected producer errors propagate unchanged without fabricated diagnostics',()=>{
 const error=Error('Native world geometry: unexpected plain error'),v={revision:1};
 const {api}=nwCreatePublicApi({view:()=>v,requestReview:()=>{throw error;},getWork:()=>({review:null,apply:null})});
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:'x',dx:1,dy:0}),e=>e===error);
 const a=api.edit.lastAttempt();assert.equal(a.message,error.message);assert.equal(a.work,null);assert(!Object.hasOwn(a,'diagnostic'));
});

test('API pre-dispatch reporting is observational and does not overwrite attempt evidence or consume consent',()=>{
 const {host,api:original}=fixture(),base=host.view(),seen=[];
 const {api}=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>host.previewCoordinated(q),isReviewCurrent:r=>host.isReviewCurrent(r),requestApply:(r,ids)=>host.applyMove(r,ids),requestCancel:()=>host.cancelMove(),getHistory:()=>host.history(),getWork:()=>host.attemptWork(),onError:e=>seen.push(e)});
 const id=original.world.getEntities('parcel')[0].id,r=api.edit.preview({operation:'translate',targetId:id,dx:1,dy:0}),prior=api.edit.lastAttempt();
 for(const [fn,code] of [[()=>api.edit.preview({operation:'mirror'}),'UNSUPPORTED_CAPABILITY'],[()=>api.edit.apply(r.reviewId,[]),'CONSENT_REQUIRED'],[()=>api.edit.apply('stale',[]),'STALE_REVIEW']]){
  assert.throws(fn,e=>seen.at(-1)===e&&nwGetDiagnostic(e).code===code);assert.equal(api.edit.lastAttempt(),prior);assert.equal(host.view(),base);
 }
 assert.equal(api.edit.apply(r.reviewId,apiApprove(r)).revision,base.revision+1);
});

test('diagnostic reporter cannot replace unexpected thrown error',()=>{
 const original=Error('unexpected'),v={revision:1};
 const {api}=nwCreatePublicApi({view:()=>v,requestReview:()=>{throw original;},getWork:()=>({review:null,apply:null}),onError:()=>{throw Error('reporter failed');}});
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:'x',dx:1,dy:0}),e=>e===original);
});

test('public rotation uses exact reviewed commitment and preserves pending reviews on invalid input',async()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id);
 assert(api.capabilities.includes('edit.rotate'));assert(api.capabilities.includes('edit.rotationClearance'));
 const r=api.edit.preview({operation:'rotate',targetIds:[...ids].reverse(),angleDegrees:180});
 assert.equal(r.intent.angleDegrees,-180);assert.deepEqual(r.intent.targetIds,[...ids].sort());assert.equal(r.allowClearance,false);
 assert.deepEqual(api.world.getSnapshot(),base);
 for(const bad of [{operation:'rotate',targetIds:ids,angleDegrees:0},{operation:'rotate',targetIds:ids,angleDegrees:90,allowClearance:'yes'},{operation:'rotate',targetIds:ids,angleDegrees:90,pivot:{x:0,y:Infinity}}])assert.throws(()=>api.edit.preview(bad),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const notices=[],off=api.events.on('worldChanged',e=>notices.push(e.reason));
 const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(receipt.revision,base.revision+1);assert.equal(receipt.history.undo,1);
 const after=api.world.getSnapshot();api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
 await Promise.resolve();assert.deepEqual(notices,['apply','undo','redo']);off();
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),e=>e.diagnostic?.code==='STALE_REVIEW');
});

test('public scaling exposes capabilities and uses exact review, consent and history',()=>{
 const {api}=fixture(),building=api.world.getEntities('building')[0],base=api.world.getSnapshot();
 for(const c of ['edit.scale','edit.resize','edit.groupScale','edit.spacingScale'])assert(api.capabilities.includes(c));
 const q={operation:'scale',mode:'resize',targetIds:[building.id],factor:0.5};
 const review=api.edit.preview(q);
 assert.deepEqual(review.intent,q);assert.equal(review.requiresConsent,true);
 assert.deepEqual(api.world.getSnapshot(),base);
 for(const bad of [{...q,factor:1},{...q,mode:'group'},{...q,allowClearance:true},{...q,pivot:{x:0,y:'0'}}])
  assert.throws(()=>api.edit.preview(bad),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.apply(review.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),base);
 const result=api.edit.apply(review.reviewId,review.effects.map(e=>e.id)),after=api.world.getSnapshot();
 assert.equal(result.history.undo,1);assert.equal(after.revision,base.revision+1);
 assert.notDeepEqual(after.project,base.project);
 assert.equal(api.world.getEntity(building.id).geometry.transform.rotation,building.geometry.transform.rotation);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
});

test('group scaling and spacing compose with translation and rotation through one API history',()=>{
 const {api,host}=fixture(),base=api.world.getSnapshot().project,ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id),states=[base];
 const commit=q=>{
  const before=api.world.getSnapshot(),r=api.edit.preview(q);
  assert.deepEqual(api.world.getSnapshot(),before);
  assert(r.effects.every(e=>ids.includes(e.id)));
  const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  assert.equal(receipt.revision,before.revision+1);
  states.push(api.world.getSnapshot().project);
 };
 commit({operation:'group-translate',targetIds:ids,dx:1,dy:0});
 commit({operation:'rotate',targetIds:ids,angleDegrees:180});
 commit({operation:'scale',mode:'group',targetIds:[...ids].reverse(),factor:0.5});
 const scaled=ids.map(id=>api.world.getEntity(id));
 commit({operation:'scale',mode:'spacing',targetIds:ids,factor:1.05});
 for(const old of scaled){
  const next=api.world.getEntity(old.id),a=old.geometry.polygons[0].outer,b=next.geometry.polygons[0].outer;
  for(let i=0;i<a.length;i++){
   assert(Math.abs((b[i].x-b[0].x)-(a[i].x-a[0].x))<1e-9);
   assert(Math.abs((b[i].y-b[0].y)-(a[i].y-a[0].y))<1e-9);
  }
 }
 commit({operation:'group-translate',targetIds:ids,dx:-0.5,dy:0});
 assert.equal(api.edit.history().undo,5);
 const before=host.view(),history=host.history(),road=api.world.getEntities('road')[0];
 assert.throws(()=>api.edit.preview({operation:'scale',mode:'resize',targetIds:[road.id],factor:0.5}),e=>e.diagnostic?.code==='UNSUPPORTED_CAPABILITY');
 assert.equal(host.view(),before);assert.deepEqual(host.history(),history);
 for(let i=states.length-2;i>=0;i--){api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,states[i]);}
 for(let i=1;i<states.length;i++){api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,states[i]);}
});

test('custom world pivot survives API review and replay, with exact geometry and history',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0],pivot={x:0,y:0};
 assert(api.capabilities.includes('edit.customPivot'));
 for(const q of [{operation:'rotate',targetIds:[p.id],angleDegrees:90,pivot},{operation:'scale',mode:'resize',targetIds:[p.id],factor:.5,pivot}]){
  const r=api.edit.preview(q);assert.deepEqual(r.intent.pivot,pivot);assert.deepEqual(api.world.getSnapshot().project,base.project);
  assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
  api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  const after=api.world.getSnapshot().project,points=api.world.getEntity(p.id).geometry.polygons[0].outer;
  assert.deepEqual(points,p.geometry.polygons[0].outer.map(v=>q.operation==='rotate'?{x:-v.y||0,y:v.x||0}:{x:v.x*.5,y:v.y*.5}));
  api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
  api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after);
  api.edit.undo();
 }
});

test('functional frontage uses exact reviewed API transactions and retains the named entrance',()=>{
 const {api,host}=fixture(),b=api.world.getEntities('building')[0],before=host.view(),q={operation:'frontage',targetId:b.id,polygonIndex:0,edgeIndex:1};
 assert(api.capabilities.includes('edit.frontage'));
 const r=indexed(api,q);assert.deepEqual(r.intent,q);assert.equal(host.view(),before);assert(r.requiresConsent);
 api.edit.cancel(r.reviewId);assert.equal(host.view(),before);
 const review=indexed(api,q);api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
 const after=api.world.getEntity(b.id),a=b.geometry.polygons[0].outer[1],d=b.geometry.polygons[0].outer[2];
 assert.deepEqual(after.payload.ports[0].point,{x:(a.x+d.x)/2,y:(a.y+d.y)/2});assert.equal(after.payload.ports[0].key,b.payload.ports[0].key);assert.deepEqual(after.geometry,b.geometry);
 assert.throws(()=>api.edit.apply(review.reviewId,review.effects.map(e=>e.id)),/stale or unknown/);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.document.project);api.edit.redo();assert.deepEqual(api.world.getEntity(b.id),after);
 assert.throws(()=>indexed(api,{...q,edgeIndex:-1}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('public vertex edits use the same immutable reviewed transaction, exact consent and history',()=>{
 const {api,host}=fixture(),base=host.view(),parcel=api.world.getEntities('parcel')[0],edge={targetId:parcel.id,polygonIndex:0,ringIndex:0,vertexIndex:0};
 for(const capability of ['edit.vertices','edit.vertexTopology','edit.vertexFrontage','edit.pathPoints'])assert(api.capabilities.includes(capability));
 const q={operation:'vertex-insert',edge,fraction:.5},r=indexed(api,q);
 assert.equal(host.view(),base);assert.equal(r.vertexPlan.family,'polygon');assert(Object.isFrozen(r.vertexPlan.lineage));
 assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 assert.equal(host.view(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view();
 assert.equal(api.world.getEntity(parcel.id).geometry.polygons[0].outer.length,parcel.geometry.polygons[0].outer.length+1);
 api.edit.undo();assert.deepEqual(host.view().document.project,base.document.project);
 api.edit.redo();const restored=host.view(),restoredHistory=host.history();assert.deepEqual(restored.document.project,after.document.project);
 const stale=indexed(api,{operation:'vertex-delete',vertices:[{...edge,vertexIndex:1}]});
 api.edit.cancel(stale.reviewId);assert.throws(()=>api.edit.apply(stale.reviewId,stale.effects.map(e=>e.id)),e=>e.diagnostic?.code==='STALE_REVIEW');
 assert.equal(host.view(),restored);assert.deepEqual(host.history(),restoredHistory);
 assert.throws(()=>indexed(api,{...q,extra:true}),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.equal(host.view(),restored);assert.deepEqual(host.history(),restoredHistory);
});

test('public recovered frontage is reviewed and cold-replayed with exact route plan',()=>{
 const {api,host}=fixture(),base=host.view(),b=api.world.getEntities('building')[0],ring=b.geometry.polygons[0].outer,p=b.payload.ports[0].point;
 const i=ring.findIndex((a,k)=>{const d=ring[(k+1)%ring.length];return a.y===d.y&&p.y===a.y&&p.x>Math.min(a.x,d.x)&&p.x<Math.max(a.x,d.x);});
 const a=ring[i],d=ring[(i+1)%ring.length],dy=Math.sign(d.x-a.x)*.25;
 const q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:{targetId:b.id,polygonIndex:0,ringIndex:0,vertexIndex:i},dx:0,dy}};
 const r=indexed(api,q);assert.equal(host.view(),base);assert.equal(r.vertexPlan.family,'frontage');assert(Object.isFrozen(r.vertexPlan.station));
 assert(r.effects.length>=2);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(api.world.getEntity(b.id).payload.ports[0].point.y,p.y+dy);
 api.edit.undo();assert.deepEqual(host.view().document.project,base.document.project);
});

test('public path insert and remove are atomic and reject endpoint movement',()=>{
 const {api,host}=fixture(),path=api.world.getEntities('accessPath')[0],base=host.view(),q={operation:'path-point-insert',targetId:path.id,segmentIndex:0,fraction:.5};
 const r=indexed(api,q);assert.equal(r.vertexPlan.family,'path');api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 assert.equal(api.world.getEntity(path.id).geometry.points.length,3);
 const before=host.view();assert.throws(()=>indexed(api,{operation:'path-point-move',targetId:path.id,pointIndices:[0],dx:1,dy:0}),e=>e.diagnostic?.code==='INVALID_INPUT');assert.equal(host.view(),before);
 const del=indexed(api,{operation:'path-point-delete',targetId:path.id,pointIndices:[1]});api.edit.apply(del.reviewId,del.effects.map(e=>e.id));assert.deepEqual(host.view().document.project,base.document.project);
});

test('RE-12H composed vertex transactions are identical in off, demand and warm fact modes',()=>{
 const results=[];
 for(const mode of ['off','demand','warm']){
  const {api,host}=fixture(mode),base=api.world.getSnapshot(),states=[base.project],outcomes=[],work=[];
  const parcel=api.world.getEntities('parcel')[0],building=api.world.getEntities('building')[0],path=api.world.getEntities('accessPath')[0];
  const addr=(entity,vertexIndex=0)=>({targetId:entity.id,polygonIndex:0,ringIndex:0,vertexIndex});
  const run=q=>{
   const before=host.view(),history=host.history(),r=indexed(api,q);
   assert.equal(host.view(),before);assert.deepEqual(host.history(),history);assert(r.requiresConsent);
   const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),after=api.world.getSnapshot();
   assert.equal(after.revision,before.revision+1);assert.equal(receipt.history.undo,history.undo+1);
   assert.deepEqual(receipt.effects,r.effects);assert.deepEqual(after.project.world.allocation,base.project.world.allocation);
   assert.deepEqual(after.project.world.entities.map(e=>e.id),base.project.world.entities.map(e=>e.id));
   assert.deepEqual(after.project.world.relations.map(e=>e.id),base.project.world.relations.map(e=>e.id));
   assert.deepEqual(after.project.world.policies,base.project.world.policies);
   nwValidateRelationships(after.project);states.push(after.project);
   outcomes.push({operation:q.operation,intent:r.intent,plan:r.vertexPlan,effects:r.effects});
   assert(r.work<=2000000);assert(receipt.work.apply.success&&receipt.work.apply.spent<=4000000);
   work.push({operation:q.operation,review:r.work,apply:receipt.work.apply.spent});
  };
  const ring=parcel.geometry.polygons[0].outer,a=ring[0],b=ring[1],center={x:ring.reduce((n,p)=>n+p.x,0)/ring.length,y:ring.reduce((n,p)=>n+p.y,0)/ring.length};
  const dx=Math.sign(center.x-(a.x+b.x)/2)*.25,dy=Math.sign(center.y-(a.y+b.y)/2)*.25;
  run({operation:'vertex-insert',edge:addr(parcel),fraction:.5});
  run({operation:'vertex-move',vertices:[addr(parcel,1)],dx,dy});
  run({operation:'vertex-delete',vertices:[addr(parcel,1)]});
  assert.deepEqual(api.world.getEntity(parcel.id),parcel);
  run({operation:'edge-move',edge:addr(parcel),dx,dy});
  const br=building.geometry.polygons[0].outer,port=building.payload.ports[0].point;
  const i=br.findIndex((a,k)=>{const b=br[(k+1)%br.length];return a.y===b.y&&a.y===port.y&&port.x>Math.min(a.x,b.x)&&port.x<Math.max(a.x,b.x);});
  assert(i>=0);
  run({operation:'vertex-frontage',edit:{operation:'edge-move',edge:addr(building,i),dx:0,dy:Math.sign(br[(i+1)%br.length].x-br[i].x)*.25}});
  // The next path is a different consumer from the reshaped building.
  const other=api.world.getEntities('accessPath').find(e=>e.id!==path.id&&e.geometry.points.length===2);
  assert(other);const endpoints=other.geometry.points;
  run({operation:'path-point-insert',targetId:other.id,segmentIndex:0,fraction:.5});
  run({operation:'path-point-insert',targetId:other.id,segmentIndex:0,fraction:.5});
  run({operation:'path-point-insert',targetId:other.id,segmentIndex:2,fraction:.5});
  run({operation:'path-point-move',targetId:other.id,pointIndices:[2],dx:.25,dy:0});
  const bent=api.world.getEntity(other.id).geometry.points;assert.deepEqual([bent[0],bent.at(-1)],endpoints);
  run({operation:'path-point-delete',targetId:other.id,pointIndices:[3,1,2]});
  assert.deepEqual(api.world.getEntity(other.id),other);
  // Refusal with redo history: no unintended state or history mutation.
  api.edit.undo();const preserved=host.view(),history=host.history();
  assert.throws(()=>indexed(api,{operation:'path-point-move',targetId:other.id,pointIndices:[0],dx:1,dy:0}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  assert.equal(host.view(),preserved);assert.deepEqual(host.history(),history);
  api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,states.at(-1));
  for(let k=states.length-2;k>=0;k--){api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,states[k]);}
  for(let k=1;k<states.length;k++){api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,states[k]);}
  const final=api.world.getSnapshot().project,save=host.save(),r=indexed(api,{operation:'vertex-insert',edge:addr(parcel),fraction:.5});
  host.open(save);assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(final));
  assert.deepEqual(host.save(),save);assert.equal(host.history().undo,0);
  assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  results.push({states,outcomes});
  console.log('ROYAL_SCULPTOR_COMPOSITION '+JSON.stringify({mode,operations:work.length,work,archive:true,history:true,stale:true}));
 }
 assert.deepEqual(results[1],results[0]);assert.deepEqual(results[2],results[0]);
});

test('indexed requests are bound to the exact session and revision, without consuming an existing valid review',()=>{
 const {api,host}=fixture(),before=api.world.getVertexSnapshot(),p=before.project.world.entities.find(e=>e.kind==='parcel'),q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
 assert(Object.isFrozen(before.reference));assert.deepEqual(before.reference,api.edit.vertexReference());
 assert(api.capabilities.includes('edit.revisionBoundReferences'));
 const r=api.edit.preview(q,before.reference),base=host.view();
 assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const invalid={...before.reference};Object.defineProperty(invalid,'revision',{enumerable:true,get(){throw Error('getter called');}});
 assert.throws(()=>api.edit.preview(q,invalid),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.equal(host.view(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 for(const change of [()=>{},()=>api.edit.undo(),()=>api.edit.redo(),()=>host.open(host.save()),()=>api.world.generate({preset:'small',seed:42,name:'Fresh',replace:true})]){
  change();const v=host.view(),hist=host.history();
  assert.throws(()=>api.edit.preview(q,before.reference),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  assert.equal(host.view(),v);assert.deepEqual(host.history(),hist);
 }
 const other=fixture(),foreign={...api.edit.vertexReference(),session:'not-this-session'};
 assert.throws(()=>other.api.edit.preview(q,foreign),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
});

test('accepted presentation faults cannot undo or duplicate commitment; repair and notification are independent',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],base=host.view(),q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5},r=indexed(api,q);
 const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),accepted=host.view(),history=host.history(),first=new Error('draw failure'),second=new Error('repair failure'),third=new Error('notice failure'),faults=[];let presents=0,repairs=0,notices=0;
 const result=nwFinishAccepted(accepted,{present(){presents++;throw first;},repair(){repairs++;throw second;},notify(){notices++;throw third;},report(e,c){faults.push({e,c});}});
 assert.equal(result,accepted);assert.equal(host.view(),accepted);assert.equal(accepted.revision,base.revision+1);assert.equal(receipt.revision,accepted.revision);assert.deepEqual(host.history(),history);
 assert.deepEqual([presents,repairs,notices],[1,1,1]);assert.deepEqual(faults.map(f=>f.e),[first,second,third]);assert.deepEqual(faults.map(f=>f.c.stage),['presentation','presentation-repair','notification']);assert(faults.every(f=>f.c.committed&&f.c.revision===accepted.revision));
 assert.equal(nwFailureKind(first),'internal');assert.equal(nwFailureKind(new NwDiagnosticError('RESOURCE_EXHAUSTED','cap')),'resource');assert.equal(nwFailureKind(new NwDiagnosticError('INVALID_INPUT','bad request')),'refusal');
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
});

test('subscriber exceptions and rejected promises are observational and do not consume accepted history',async()=>{
 const {api,host}=fixture(),events=[];api.events.on('worldChanged',()=>{throw new Error('sync listener');});api.events.on('worldChanged',async()=>{throw new Error('async listener');});api.events.on('worldChanged',e=>events.push(e));
 const p=api.world.getEntities('parcel')[0],r=indexed(api,{operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5}),receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),accepted=host.view();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(events.length,1);assert.equal(events[0].revision,receipt.revision);assert.equal(host.view(),accepted);assert.equal(host.history().undo,1);
 assert.equal(api.edit.lastFault().stage,'subscriber');assert.equal(api.edit.lastFault().committed,true);assert.equal(api.edit.lastFault().revision,receipt.revision);
});

test('journal is bounded, redacted, detached and observational; reports omit world unless explicitly supplied',()=>{
 const journal=nwCreateDiagnosticJournal(),id='e:'+'a'.repeat(32)+':1',error=new NwDiagnosticError('GEOMETRIC_CONFLICT','secret@example.com',{affectedRecordIds:[id],geometryRefs:[{recordId:id,part:'edge',polygonIndex:0,ringIndex:0,index:1}]});
 for(let i=0;i<100;i++)journal.record({stage:'review',operation:'vertex-move',revision:i,session:'a'.repeat(32),error,work:{spent:50,limit:100}});
 const snapshot=journal.snapshot();assert.equal(snapshot.entries.length,64);assert(snapshot.bytes<=NW_JOURNAL_LIMITS.bytes);assert.equal(snapshot.entries[0].revision,36);assert(Object.isFrozen(snapshot.entries[0]));
 const report=journal.report({apiVersion:'0.15.0',revision:99,session:'a'.repeat(32)});
 assert(!JSON.stringify(report).includes('secret@example.com'));assert(!Object.hasOwn(report,'archive'));assert.equal(report.journal.entries.at(-1).diagnostic.geometryRefs[0].index,1);
 journal.clear();assert.equal(journal.snapshot().entries.length,0);assert.equal(snapshot.entries.length,64);
});

test('recovery slot preserves last good archive on quota, corrupt input and oversize failure',()=>{
 const {api,host}=fixture(),store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},slot=nwCreateRecoverySlot(()=>storage),base=host.view(),save=host.save();
 assert.equal(slot.present(),false);slot.write(save);assert.deepEqual(slot.read(),save);
 const prior=store.get(NW_CHECKPOINT_KEY);storage.setItem=()=>{throw Error('quota');};
 assert.throws(()=>slot.write(save),/quota/);assert.equal(store.get(NW_CHECKPOINT_KEY),prior);
 assert.throws(()=>slot.write(new Uint8Array(NW_CHECKPOINT_LIMIT+1)));assert.throws(()=>slot.write(new TextEncoder().encode('bad')));
 store.set(NW_CHECKPOINT_KEY,'bad');assert.throws(()=>slot.read());assert.equal(host.view(),base);
 store.set(NW_CHECKPOINT_KEY,prior);host.open(slot.read());assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(base.document.project));assert.equal(host.history().undo,0);
 slot.clear();assert.equal(slot.present(),false);
});

test('public journal records genuine attempt and accepted evidence and can be cleared',()=>{
 const {api}=fixture(),p=api.world.getEntities('parcel')[0],q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
 const r=indexed(api,q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const entries=api.edit.diagnosticJournal().entries;
 assert(entries.some(e=>e.stage==='review'&&e.operation==='vertex-insert'&&e.success&&e.work.spent>0));
 assert(entries.some(e=>e.stage==='apply'&&e.committed));api.edit.clearDiagnosticJournal();assert.equal(api.edit.diagnosticJournal().entries.length,0);
});

test('Royal Calamity matrix: genuine host review, verification, apply and cache-boundary failures preserve accepted world',async()=>{
 const create=await calamityHostFactory(),results=[];
 for(const factMode of ['off','warm']){
  let n=0,armed=null,kind=null;
  const injected=new Error('calamity: unexpected subsystem exception');
  const host=create({factMode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-01T00:00:00.000Z',calamity(stage,m){if(stage!==armed)return;if(kind==='budget'){m.spend(m.snapshot().remaining+1);return;}throw injected;}});
  host.generate({preset:'small',seed:42,name:'Calamity'});
  const p=host.view().document.project.world.entities.find(e=>e.kind==='parcel'),q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
  const initial=host.previewVertex(q);host.applyMove(initial,initial.effects.map(e=>e.id));host.undo();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);
  for(const stage of ['review-after-choice','review-verifier','apply-before-replay','apply-verifier','apply-before-cache','apply-after-cache'])for(const fault of ['budget','exception']){
   armed=null;const review=stage.startsWith('apply')?host.previewVertex(q):null;armed=stage;kind=fault;
   const expected=fault==='budget'?'RESOURCE_EXHAUSTED':stage.includes('verifier')?'INTERNAL_VERIFICATION_DEFECT':null;
   assert.throws(()=>review?host.applyMove(review,review.effects.map(e=>e.id)):host.previewVertex(q),e=>expected?nwGetDiagnostic(e)?.code===expected:e===injected);
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
   const work=host.attemptWork()[review?'apply':'review'];assert.equal(work.success,false);assert(work.spent<=work.limit);
   if(review){assert.equal(host.isReviewCurrent(review),false);assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');}
   results.push({mode:factMode,stage,fault,spent:work.spent,limit:work.limit});
  }
  armed=null;host.redo();host.undo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  const r=host.previewVertex(q);host.applyMove(r,r.effects.map(e=>e.id));nwValidateRelationships(host.view().document.project);assert.equal(host.history().undo,1);assert.equal(host.history().redo,0);
 }
 console.log('ROYAL_CALAMITY_HOST '+JSON.stringify({cases:results.length,results,atomic:true,recovered:true}));
});

test('Royal Calamity: malformed review/consent, corrupt archive and cache modes retain exact accepted state',()=>{
 for(const mode of ['off','warm']){
  const {api,host}=fixture(mode),base=host.view(),bytes=nwCanonicalWorldBytes(base.document.project),history=host.history(),p=api.world.getEntities('parcel')[0],q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
  let reads=0;const malicious={...q.edge};Object.defineProperty(malicious,'vertexIndex',{enumerable:true,get(){reads++;throw Error('accessor executed');}});
  assert.throws(()=>indexed(api,{...q,edge:malicious}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(reads,0);
  const r=indexed(api,q),ids=r.effects.map(e=>e.id),bad=[...ids];Object.defineProperty(bad,'0',{enumerable:true,get(){reads++;throw Error('consent getter');}});
  assert.throws(()=>api.edit.apply(r.reviewId,bad),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(reads,0);
  assert.throws(()=>host.open(new TextEncoder().encode('{"format":"mappo-project"}')));
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  api.edit.apply(r.reviewId,ids);assert.equal(host.history().undo,1);
 }
});

test('Royal Compass formation uses one exact reviewed transaction, one event and one undo',async()=>{
 const {api,host}=fixture(),base=host.view(),parcels=api.world.getEntities('parcel'),history=host.history(),events=[];
 const off=api.events.on('worldChanged',e=>events.push(e));
 let request,moves;
 for(const a of parcels.slice(0,8))for(const b of parcels.slice(0,8)){
  if(request||a.id===b.id)continue;
  const q={operation:'formation',targetIds:[a.id,b.id],mode:'left'};
  try{moves=nwFormationMoves(base.document.project,q);request=q;}catch(e){if(nwGetDiagnostic(e)?.code!=='INVALID_INPUT')throw e;}
 }
 assert(request);assert(api.capabilities.includes('edit.formation'));
 const r=api.edit.preview(request);assert.equal(r.strategy,'formation');assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 assert.deepEqual(r.effects.map(e=>e.id),moves.map(q=>q.targetId));api.edit.cancel(r.reviewId);
 const again=api.edit.preview({...request,targetIds:[...request.targetIds].reverse()});assert.deepEqual(again.effects,r.effects);
 api.edit.apply(again.reviewId,again.effects.map(e=>e.id));await Promise.resolve();assert.equal(events.length,1);assert.equal(host.history().undo,1);
 for(const q of moves){const a=base.document.project.world.entities.find(e=>e.id===q.targetId),b=api.world.getEntity(q.targetId);assert.deepEqual(b.geometry.polygons,a.geometry.polygons.map(p=>({outer:p.outer.map(v=>({...v,x:v.x+q.dx||0,y:v.y+q.dy||0})),holes:p.holes.map(h=>h.map(v=>({...v,x:v.x+q.dx||0,y:v.y+q.dy||0})))})));}
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.document.project);off();
 const bad={...request};Object.defineProperty(bad,'mode',{enumerable:true,get(){throw Error('getter must not execute');}});assert.throws(()=>nwNormalizeFormation(bad),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('formation distribution fixes outer anchors and computes equal centers or gaps',()=>{
 const p=(id,x,w)=>({id,kind:'parcel',geometry:{kind:'area',polygons:[{outer:[{x,y:0},{x:x+w,y:0},{x:x+w,y:2},{x,y:2}],holes:[]}]}});
 const base={world:{entities:[p('a',0,2),p('b',4,4),p('c',20,2)]}},ids=['c','a','b'];
 assert.deepEqual(nwFormationMoves(base,{operation:'formation',targetIds:ids,mode:'centers-x'}).map(q=>[q.targetId,q.dx]),[['b',5]]);
 assert.deepEqual(nwFormationMoves(base,{operation:'formation',targetIds:ids,mode:'gaps-x'}).map(q=>[q.targetId,q.dx]),[['b',5]]);
 assert.deepEqual(nwFormationMoves(base,{operation:'formation',targetIds:ids,mode:'left'}).map(q=>[q.targetId,q.dx]),[['b',-4],['c',-20]]);
});

test('Royal Replication creates fresh IDs atomically, retains allocation after undo, and preserves originals',()=>{
 const {api,host}=fixture(),base=host.view(),p=api.world.getEntities('parcel')[0],q={operation:'replicate',targetIds:[p.id],mode:'copy',dx:1,dy:2};
 assert(api.capabilities.includes('edit.replication'));const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='parcel').id;
 assert.notEqual(id,p.id);assert.equal(host.view(),base);assert(r.effects.every(e=>e.action==='create'));api.edit.cancel(r.reviewId);
 const again=api.edit.preview(q);assert.deepEqual(again.effects,r.effects);
 api.edit.apply(again.reviewId,again.effects.map(e=>e.id));assert.equal(host.history().undo,1);
 assert.deepEqual(api.world.getEntity(p.id),p);const copy=api.world.getEntity(id);assert.equal(copy.origin,'authored');
 assert.deepEqual(copy.geometry.polygons[0].outer,p.geometry.polygons[0].outer.map(v=>({x:v.x+1,y:v.y+2})));
 api.edit.undo();assert.equal(api.world.getEntities('parcel').some(e=>e.id===id),false);
 const next=api.edit.preview(q);assert.notEqual(next.effects.find(e=>e.kind==='parcel').id,id);api.edit.cancel(next.reviewId);
});

test('Royal Replication mirror copy preserves winding and original, reflection is exact on parcel',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],q={operation:'replicate',targetIds:[p.id],mode:'copy-mirror-x',dx:5,dy:0};
 const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='parcel').id;api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const ring=p.geometry.polygons[0].outer,pivot=(Math.min(...ring.map(v=>v.x))+Math.max(...ring.map(v=>v.x)))/2;
 assert.deepEqual(api.world.getEntity(id).geometry.polygons[0].outer,ring.map(v=>({x:2*pivot-v.x+5,y:v.y})).reverse());
 assert.deepEqual(api.world.getEntity(p.id),p);assert.equal(host.history().undo,1);
});

test('replication refuses copying protected source, duplicate roots and unsupported road',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],road=api.world.getEntities('road')[0],q={operation:'replicate',targetIds:[p.id],mode:'copy',dx:2,dy:0};
 const lock=host.previewPolicy({kind:'lock',targetId:p.id,aspect:'existence',enabled:true});host.applyMove(lock,lock.effects.map(e=>e.id));const base=host.view();
 assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 assert.throws(()=>api.edit.preview({...q,targetIds:[p.id,p.id]}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({...q,targetIds:[road.id]}),e=>nwGetDiagnostic(e)?.code==='UNSUPPORTED_CAPABILITY');assert.equal(host.view(),base);
});

test('functional replication creates independent access records and exact replay; no source mutation',()=>{
 const {api,host,base,b,binding,path,connection}=replicationFunctionalFixture(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const chosen=nwChooseReplication(base,q,nwCreateStructureMeter(2000000));
 const result=nwBuildReviewedReplication(base,q,chosen.plan,nwCreateStructureMeter(4000000));assert.deepEqual(result.project,chosen.proposal.project);
 nwVerifyReplicationDelta(base,result.project,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000));
 const r=api.edit.preview(q),newId=r.effects.find(e=>e.kind==='building').id;
 assert.equal(host.view().document.project,base);assert.equal(r.effects.length,5);assert(r.effects.every(e=>e.action==='create'));
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view().document.project,service=replicationAssertService(after,newId,b);
 assert.notEqual(service.binding.id,binding.id);assert.notEqual(service.path.id,path.id);assert.notEqual(service.connection.id,connection.id);
 assert.equal(service.path.origin,'reconstructed');assert.equal(service.b.origin,'authored');
 assert.deepEqual(service.b.geometry.transform,{...b.geometry.transform,x:b.geometry.transform.x+20});
 for(const e of base.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 for(const e of base.world.relations)assert.deepEqual(after.world.relations.find(x=>x.id===e.id),e);
 const altered=structuredClone(result.project);altered.world.entities.find(e=>e.id===b.id).payload.height++;
 assert.throws(()=>nwVerifyReplicationDelta(base,altered,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
 api.edit.undo();assert.deepEqual(host.view().document.project,{...base,world:{...base.world,allocation:after.world.allocation}});
 api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(after));
});

test('functional mirror X preserves identities; reflected copy Y reaches opposite road side',()=>{
 const {api,host,base,b,binding,path,connection}=replicationFunctionalFixture();
 const mirror={operation:'replicate',targetIds:[b.id],mode:'mirror-x',dx:0,dy:0};
 const before=host.view(),r=api.edit.preview(mirror);assert.equal(host.view(),before);assert(r.effects.every(e=>e.action!=='create'&&e.action!=='retire'));
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view().document.project,s=replicationAssertService(after,b.id,b);
 assert.equal(s.binding.id,binding.id);assert.equal(s.path.id,path.id);assert.equal(s.connection.id,connection.id);assert.deepEqual(after.world.allocation,base.world.allocation);
 const points=e=>nwGeometryWorldPolygons(e,nwCreateStructureMeter()).flatMap(p=>p.outer).map(v=>[v.x,v.y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 assert.deepEqual(points(s.b),points(b));api.edit.undo();assert.deepEqual(host.view().document.project,base);
 // Reflect across the source bounds center then offset across the
 // horizontal provider centerline, giving the copy a north-facing door.
 const ys=points(b).map(v=>v[1]),pivot=(Math.min(...ys)+Math.max(...ys))/2,road=base.world.entities.find(e=>e.id===connection.targetId),j=base.world.entities.find(e=>e.id===road.payload.startId);
 const q={operation:'replicate',targetIds:[b.id],mode:'copy-mirror-y',dx:0,dy:2*(j.geometry.position.y-pivot)};
 const rr=api.edit.preview(q),id=rr.effects.find(e=>e.kind==='building').id;api.edit.apply(rr.reviewId,rr.effects.map(e=>e.id));
 const ss=replicationAssertService(host.view().document.project,id,b);
 assert.equal(ss.connection.targetId,connection.targetId);assert.notEqual(ss.connection.payload.targetPort.side,connection.payload.targetPort.side);
 assert.deepEqual(points(ss.b),points(b).map(([x,y])=>[x,2*j.geometry.position.y-y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]));
});

test('overlapping functional copy refuses atomically without allocation, history or events',()=>{
 const {api,host,b}=replicationFunctionalFixture(),before=host.view(),history=host.history();
 assert.throws(()=>api.edit.preview({operation:'replicate',targetIds:[b.id],mode:'copy',dx:1,dy:0}),e=>['NO_VERIFIED_CANDIDATE','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT'].includes(nwGetDiagnostic(e)?.code));
 assert.equal(host.view(),before);assert.deepEqual(host.history(),history);
});

test('Open Kingdom: land, protection and retirement use exact public review and commit',()=>{
 const {api,host}=fixture();
 const before=host.view(),q={operation:'land-create',minX:160,minY:0,maxX:180,maxY:20};
 assert(api.capabilities.includes('edit.land'));assert(api.capabilities.includes('edit.policy'));assert(api.capabilities.includes('edit.retire'));
 const create=api.edit.preview(q);assert.equal(host.view(),before);
 const id=create.effects.find(e=>e.kind==='parcel'&&e.action==='create').id;
 api.edit.apply(create.reviewId,create.effects.map(e=>e.id));assert(api.world.getEntity(id));
 const reshape=api.edit.preview({operation:'land-reshape',targetId:id,minX:160,minY:0,maxX:182,maxY:20});
 api.edit.apply(reshape.reviewId,reshape.effects.map(e=>e.id));
 const split=api.edit.preview({operation:'land-split',targetId:id,axis:'x',cut:170});api.edit.apply(split.reviewId,split.effects.map(e=>e.id));
 assert(api.world.getEntity(id));
 const lock=api.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'existence',enabled:true});api.edit.apply(lock.reviewId,lock.effects.map(e=>e.id));
 const protectedBase=host.view();assert.throws(()=>api.edit.preview({operation:'retire',targetId:id}));assert.equal(host.view(),protectedBase);
 const unlock=api.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'existence',enabled:false});api.edit.apply(unlock.reviewId,unlock.effects.map(e=>e.id));
 const retire=api.edit.preview({operation:'retire',targetId:id});assert(api.world.getEntity(id));api.edit.apply(retire.reviewId,retire.effects.map(e=>e.id));assert.equal(api.world.getEntity(id),null);
 api.edit.undo();assert(api.world.getEntity(id));
});

test('Open Kingdom: native archive import is explicit, bounded, atomic and invalidates old reviews',async()=>{
 const {api,host}=fixture(),snapshot=api.world.getSnapshot(),text=api.world.exportArchive(),base=host.view();
 assert.equal(typeof text,'string');assert(api.capabilities.includes('world.archiveImport'));
 assert.throws(()=>api.world.importArchive({text,replace:false}),/replacement required/);
 assert.throws(()=>api.world.importArchive({text:'{',replace:true}));assert.equal(host.view(),base);
 assert.throws(()=>api.world.importArchive({text:'x'.repeat(20*1024*1024+1),replace:true}),/byte limit/);assert.equal(host.view(),base);
 const id=api.world.getEntities('parcel')[0].id,r=api.edit.preview({operation:'translate',targetId:id,dx:1,dy:0});
 const notices=[];const off=api.events.on('worldChanged',e=>notices.push(e));
 const receipt=api.world.importArchive({text,replace:true});assert.equal(receipt.reason,'open');assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(snapshot.project));
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),/stale/i);
 await Promise.resolve();assert.equal(notices.length,1);assert.equal(notices[0].reason,'open');off();
});

test('Open Kingdom: explicit direct translation mode retains review and exact consent',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],base=host.view();
 const q={operation:'translate-direct',targetId:p.id,dx:1,dy:0};assert(api.capabilities.includes('edit.translationModes'));
 assert.throws(()=>api.edit.preview({...q,allowClearance:true}),/invalid request fields/);assert.equal(host.view(),base);
 const r=api.edit.preview(q);assert.equal(host.view(),base);assert.equal(api.edit.lastAttempt().success,true);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.notEqual(host.view(),base);api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(base.document.project));
});

test('Open Kingdom: private mounted token lookup cannot authorize a stale or superseded review',()=>{
 const {api,host,review,reviewIdFor}=fixture(),p=api.world.getEntities('parcel')[0],q={operation:'translate-direct',targetId:p.id,dx:1,dy:0};
 const first=api.edit.preview(q),old=review();assert.equal(reviewIdFor(old),first.reviewId);assert.equal(reviewIdFor({...old}),null);
 const second=api.edit.preview(q),now=review();assert.equal(reviewIdFor(old),null);assert.equal(reviewIdFor(now),second.reviewId);
 api.edit.cancel(second.reviewId);assert.equal(reviewIdFor(now),null);
 const third=api.edit.preview(q),pending=review();host.cancelMove();assert.equal(reviewIdFor(pending),null);
 assert.throws(()=>api.edit.apply(third.reviewId,third.effects.map(e=>e.id)),/stale/i);
 const fourth=api.edit.preview(q),committed=review();api.edit.apply(fourth.reviewId,fourth.effects.map(e=>e.id));assert.equal(reviewIdFor(committed),null);assert.equal(api.edit.lastAttempt().stage,'apply');
});

test('Open Kingdom: initial generation through the public API has revision zero baseline',()=>{
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const {api}=nwCreatePublicApi({view:()=>host.view(),requestGenerate:spec=>host.generate(spec),getHistory:()=>host.history(),getWork:()=>host.attemptWork()});
 assert.equal(host.view(),null);assert.throws(()=>api.world.getSnapshot(),/no accepted world/);
 const q={preset:'small',seed:42,name:'First world',replace:true};assert.throws(()=>api.world.generate({...q,replace:false}),/replacement required/);assert.equal(host.view(),null);
 const first=api.world.generate(q);assert.equal(first.baseRevision,0);assert.equal(first.revision,1);assert.equal(api.world.getSnapshot().project.world.name,q.name);
 const reset=api.world.reset({replace:true});assert.equal(reset.baseRevision,1);assert.equal(reset.revision,2);assert.notEqual(reset.worldId,first.worldId);
});

test('Open Kingdom: workspace archive export validates camera without accepted-state mutation',()=>{
 const {api,host}=fixture(),base=host.view(),workspace={schemaVersion:2,view:{camera:{x:12,y:24,zoom:2},fitOnLoad:false}};
 assert(api.capabilities.includes('world.archiveWorkspace'));assert.deepEqual(JSON.parse(api.world.exportArchive(workspace)).workspace,workspace);assert.equal(host.view(),base);
 assert.throws(()=>api.world.exportArchive({...workspace,view:{...workspace.view,camera:{x:0,y:0,zoom:0}}}),/camera range/);assert.equal(host.view(),base);
 const malformed=String.fromCharCode(0xd800);assert.throws(()=>api.world.importArchive({text:malformed,replace:true}),/unpaired surrogate/);assert.equal(host.view(),base);
 const receipt=api.world.importArchive({text:api.world.exportArchive(workspace),replace:true});assert.equal(receipt.reason,'open');assert.deepEqual(host.view().document.workspace,workspace);
 assert.throws(()=>api.world.reset({replace:true}),/no API generation/);
});

test('Royal Library: versioned manifest matches actual public namespace, capability and diagnostic vocabulary',()=>{
 const {api}=fixture();const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.75.0/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.apiVersion,api.apiVersion);assert.equal(manifest.schemaVersion,api.schemaVersion);assert.equal(manifest.diagnosticVersion,api.diagnosticVersion);
 assert.deepEqual(manifest.capabilities,api.capabilities);assert.deepEqual(manifest.diagnostics.map(d=>d.code),api.diagnosticCodes);
 const names=Object.keys(api).filter(k=>['world','edit','events'].includes(k)).flatMap(k=>Object.keys(api[k]).map(n=>k+'.'+n)).sort();
 assert.deepEqual(Object.keys(manifest.methods).sort(),names);
 for(const operation of manifest.operations){assert.equal(operation.requestSchema.properties.operation.const,operation.operation);assert(operation.requestSchema.required.includes('operation'));}
 const reference=nwReadApiManifestFile(new URL('../docs/api/0.75.0/reference.md',import.meta.url),'utf8');for(const name of names)assert(reference.includes('`'+name+'`')||reference.includes(name));
 const versionRoot=new URL('../docs/api/'+api.apiVersion+'/',import.meta.url);
 for(const name of ['manifest.json','reference.md','quickstart.md','integration.md'])assert.doesNotThrow(()=>nwReadApiManifestFile(new URL(name,versionRoot),'utf8'),'Complete API documentation requires '+name);
 for(const document of [new URL('../docs/api/README.md',import.meta.url),...['reference.md','quickstart.md','integration.md'].map(name=>new URL(name,versionRoot))]){
  const text=nwReadApiManifestFile(document,'utf8');for(const match of text.matchAll(/\]\(([^)]+)\)/g)){const target=match[1].split('#')[0];if(!target||/^[a-z][a-z0-9+.-]*:/i.test(target))continue;assert.doesNotThrow(()=>nwReadApiManifestFile(new URL(target,document),'utf8'),'API documentation link must resolve: '+target);}
 }
});

test('Royal Handbook: every registered executable tutorial uses the real public API',async t=>{
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.75.0/manifest.json',import.meta.url),'utf8'));
 const guide=nwReadApiManifestFile(new URL('../docs/api/0.75.0/quickstart.md',import.meta.url),'utf8');
 const blocks=[...guide.matchAll(/<!-- example:([a-z-]+) -->\n\x60\x60\x60js\n([\s\S]*?)\n\x60\x60\x60/g)];
 assert.deepEqual(blocks.map(b=>b[1]),manifest.examples.map(e=>e.id));
 for(const [,id,source] of blocks)await t.test(id,async()=>{
  let {api}=fixture();let approvals=0,checks=0;
  if(id==='terrain-terraces'){
   const {nwEmptyProject}=await import('../src/native/engine/world-structure.js');
   const {nwEncodeNativeDocument}=await import('../src/native/engine/world-archive.js');
   const {nwCreateEditorHost:create}=await import('../src/native/engine/preview-host.js');
   const h=create(),stamp='2026-12-14T00:00:00.000Z';
   h.open(nwEncodeNativeDocument({format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',createdAt:stamp,savedAt:stamp,project:nwEmptyProject('a'.repeat(32),'b'.repeat(32),'Empty')}));
   api=nwCreatePublicApi({view:h.view,requestReview:h.previewLand,isReviewCurrent:h.isReviewCurrent,requestApply:h.applyMove,requestCancel:h.cancelMove,getWork:h.attemptWork,getHistory:h.history}).api;
  }
  // Repository-owned code only; no arbitrary user/mod execution in the application.
  const run=Function('"use strict"; return '+source)();
  const approve=review=>{assert(review.requiresConsent);assert(Object.isFrozen(review.effects));approvals++;return true;};
  const check=(condition,label)=>{checks++;assert(condition,label);};
  const result=await run(api,approve,check);assert(result);assert(checks>0);
  if(!['archive-and-refusal','studio-generation'].includes(id))assert(approvals>0);
 });
});

test('Royal Archives: all canonical edit variants match manifest and public admission',()=>{
 const {host}=fixture(),base=host.view();const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.75.0/manifest.json',import.meta.url),'utf8'));
 let admitted=null;const sentinel=new NwDiagnosticError('CANDIDATE_UNAVAILABLE','Royal Library admission probe');
 const {api}=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>{admitted=q;throw sentinel;},getWork:()=>host.attemptWork(),getHistory:()=>host.history()});
 const [p,p2]=api.world.getEntities('parcel'),b=api.world.getEntities('building')[0],road=api.world.getEntities('road')[0],path=api.world.getEntities('accessPath')[0],[j,j2]=api.world.getEntities('junction');
 const edge={targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},delta={dx:1,dy:0},bounds={minX:160,minY:0,maxX:180,maxY:20};
 const requests=[
  {operation:'translate',targetId:p.id,...delta},{operation:'translate-direct',targetId:p.id,...delta},{operation:'translate-access',targetId:b.id,...delta},{operation:'translate-adaptive',targetId:b.id,...delta},
  {operation:'group-translate',targetIds:[p.id,p2.id],...delta},{operation:'rotate',targetIds:[p.id],angleDegrees:45},{operation:'scale',mode:'resize',targetIds:[b.id],factor:.5},{operation:'scale',mode:'resize',targetIds:[b.id],factorX:.5,factorY:.75},{operation:'formation',targetIds:[p.id,p2.id],mode:'left'},{operation:'replicate',targetIds:[p.id],mode:'copy',...delta},
  {operation:'frontage',targetId:b.id,polygonIndex:0,edgeIndex:1},{operation:'building-create',...bounds,height:3,angleDegrees:37},{operation:'land-create',...bounds},{operation:'land-reshape',targetId:p.id,...bounds},{operation:'land-split',targetId:p.id,axis:'x',cut:170},{operation:'land-merge',targetId:p.id,otherId:p2.id},{operation:'land-shared-edge',targetId:p.id,otherId:p2.id,cut:170},{operation:'container-create',containerKind:'settlement',...bounds},{operation:'container-reshape',targetId:api.world.getEntities('settlement')[0].id,...bounds},{operation:'land-create-polygon',polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'land-reshape-polygon',targetId:p.id,polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'container-create-polygon',containerKind:'region',polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'container-reshape-polygon',targetId:api.world.getEntities('settlement')[0].id,polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'admin-attach',sourceId:p.id,targetId:api.world.getEntities('region')[0].id,relationKind:'member-of'},{operation:'admin-detach',relationId:base.document.project.world.relations.find(r=>r.kind==='admin-owner').id},{operation:'admin-reassign',relationId:base.document.project.world.relations.find(r=>r.kind==='admin-owner').id,targetId:api.world.getEntities('settlement')[0].id},{operation:'container-retire',targetId:api.world.getEntities('region')[0].id},{operation:'retire',targetId:p.id},{operation:'group-retire',targetIds:[p.id,p2.id]},
  {operation:'road-draw',nodes:[{x:300,y:300},{x:340,y:300}],width:6},{operation:'junction-create',x:170,y:44},{operation:'junction-retire',targetId:j.id},{operation:'road-create',startId:j.id,endId:j2.id,width:6},{operation:'road-retire',targetId:road.id},{operation:'road-split',targetId:road.id,distance:24},{operation:'road-create-crossroads',targetId:road.id,startId:j.id,endId:j2.id,width:6},{operation:'road-merge',targetId:j.id},{operation:'junction-weld',sourceId:j.id,targetId:j2.id},{operation:'road-reshape',targetId:road.id,interior:[{x:24,y:5}]},{operation:'road-width',targetId:road.id,width:8},
  {operation:'policy',targetId:p.id,kind:'rule',actor:'manual',action:'translate',decision:'deny'},{operation:'policy',targetId:p.id,kind:'lock',aspect:'existence',enabled:true},
  {operation:'vertex-move',vertices:[edge],...delta},{operation:'vertex-delete',vertices:[edge]},{operation:'vertex-insert',edge,fraction:.5},{operation:'edge-move',edge,...delta},{operation:'vertex-frontage',edit:{operation:'edge-move',edge:{...edge,targetId:b.id},...delta}},
  {operation:'corner-move',edges:[edge,{...edge,vertexIndex:1}],...delta},{operation:'building-ring-add',targetId:b.id,polygonIndex:null,points:[{x:30,y:0},{x:38,y:0},{x:38,y:8},{x:30,y:8}]},
  {operation:'path-point-move',targetId:path.id,pointIndices:[1],...delta},{operation:'path-point-delete',targetId:path.id,pointIndices:[1]},{operation:'path-point-insert',targetId:path.id,segmentIndex:0,fraction:.5},
  ...['access-disconnect','access-reconnect','access-regenerate'].map(operation=>({operation,targetId:b.id})),
  {operation:'bridge-create',intervals:[{carrierId:road.id,fromDistance:1,toDistance:2}],name:'Bridge',deckWidth:8},
  {operation:'bridge-reshape',targetId:p.id,intervals:[{carrierId:road.id,fromDistance:1,toDistance:2}],name:'Bridge',deckWidth:8},
  {operation:'bridge-retire',targetId:p.id},
  {operation:'crossing-create',carrier:{kind:'road',nodes:[{x:300,y:0},{x:400,y:0}],width:4},spans:[{fromDistance:20,toDistance:80,name:'Bridge',deckWidth:8}]},
  {operation:'water-crossing',water:{operation:'container-create',containerKind:'waterBody',waterKind:'river',name:'River',...bounds},bridges:[{operation:'bridge-create',intervals:[{carrierId:road.id,fromDistance:1,toDistance:2}],name:'Bridge',deckWidth:8}]}
 ];
 requests.push({operation:'automatic-crossing',edit:{operation:'road-draw',nodes:[{x:300,y:0},{x:400,y:0}],width:4}},{operation:'bridge-customize',targetId:p.id,appearance:'stone'});
 requests.push({operation:'water-translate',targetId:p.id,dx:1,dy:0});
 requests.push({operation:'bridge-end-adjust',targetId:p.id,intervalIndex:0,end:'end',distance:65});
 requests.push({operation:'bridge-carrier-retire',targetId:p.id});
 requests.push({operation:'asset-import',text:'{}'});
 requests.push({operation:'building-image-attach',targetId:b.id,imagery:{format:'rgba8',width:1,height:1,rgba:['/wAA/w==']}},{operation:'building-image-remove',targetId:b.id},{operation:'building-image-create',polygons:[{outer:[{x:160,y:0},{x:180,y:0},{x:160,y:20}],holes:[]}],height:8,imagery:{format:'rgba8',width:1,height:1,rgba:['/wAA/w==']}});
 requests.push({operation:'asset-detach',targetId:b.id},{operation:'asset-retire-definition',targetId:b.id},{operation:'asset-remove-preserve',targetId:b.id},{operation:'asset-rename',targetId:b.id,name:'Renamed'},{operation:'building-height',targetId:b.id,height:6});
 requests.push({operation:'asset-capture',targetId:b.id,name:'Tower'},{operation:'asset-functionalize',definitionId:b.id,name:'Functional tower',polygonIndex:0,edgeIndex:0,fraction:.5},{operation:'asset-instantiate',definitionId:b.id,x:300,y:300,angleDegrees:37});
 requests.push({operation:'building-image-align',targetId:b.id,placement:{x:0,y:0,ux:12,uy:0,vx:0,vy:12,opacity:.5,clip:true}});
 requests.push({operation:'image-resource-retire',targetId:b.id});
 requests.push({operation:'canvas-appearance-edit',text:JSON.stringify({format:'mappo-canvas-state',formatVersion:1,requiredDomains:['mappo.canvas-appearance/1'],defaults:{},regions:[],objects:[]}),expectedRevision:base.revision});
 requests.push({operation:'artwork-catalogue-edit',text:JSON.stringify({format:'mappo-artwork-catalogue',formatVersion:1,requiredDomains:['mappo.canvas-artwork/1'],resources:[],entries:[],objects:[]}),expectedRevision:base.revision});
 requests.push({operation:'artwork-matching-edit',text:JSON.stringify({format:'mappo-artwork-matching',formatVersion:1,requiredDomains:['mappo.canvas-matching/1'],rules:[],objects:[]}),expectedRevision:base.revision});
 for(const action of ['install','update'])requests.push({operation:'canvas-preset-'+action,text:'{}',choices:[],expectedRevision:base.revision});for(const action of ['untrack','reset-local'])requests.push({operation:'canvas-preset-'+action,paths:[],expectedRevision:base.revision});
 for(const action of ['install','update'])requests.push({operation:'artwork-update-'+action,text:'{}',choices:[],cleanupResourceKeys:[],expectedRevision:base.revision});requests.push({operation:'artwork-update-untrack',expectedRevision:base.revision});
 requests.push({operation:'theme-import',text:'{}',selection:{libraries:[],city:[],appearance:[],artwork:[],matching:[]},expectedRevision:base.revision});
 requests.push({operation:'theme-update-bundle',text:'{}',selection:{materials:[],appearance:{mode:'skip',choices:[]},artwork:{mode:'skip',choices:[],cleanupResourceKeys:[]}},expectedRevision:base.revision});
 const polygons=[{outer:[{x:1,y:1},{x:10,y:1},{x:10,y:10}],holes:[]}];
 requests.push({operation:'terrain-create',parentId:null,name:'Shelf',deltaMm:5000,polygons},
  {operation:'terrain-height',targetId:p.id,deltaMm:5000},{operation:'terrain-reshape',targetId:p.id,polygons},
  {operation:'terrain-transform',targetId:p.id,pivotX:0,pivotY:0,scaleX:1,scaleY:1,angleDegrees:10,dx:1,dy:2},
  {operation:'terrain-copy',targetId:p.id,parentId:null,dx:50,dy:50},{operation:'terrain-retire',targetId:p.id},
  {operation:'terrain-ramp',startId:j.id,endId:j2.id,width:3,mode:'road',interior:[]});
 const seen=new Set(),reference=api.edit.vertexReference();
 assert.equal(requests.length,manifest.operations.length);
 for(const request of requests){
  const matches=manifest.operations.map((op,i)=>({op,i})).filter(({op})=>nwManifestAccepts(op.requestSchema,request));
  assert.equal(matches.length,1,request.operation);const {op,i}=matches[0];assert(!seen.has(i));seen.add(i);
  assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,request));
  const invalid={...request};delete invalid.operation;assert(!nwManifestAccepts(op.requestSchema,invalid));
  admitted=null;
  if(op.referenceRequired){assert.throws(()=>api.edit.preview(request),e=>e.diagnostic?.code==='INVALID_INPUT');assert.equal(admitted,null);assert.throws(()=>api.edit.preview(request,{...reference,revision:reference.revision+1}),e=>e.diagnostic?.code==='STALE_REVIEW');assert.equal(admitted,null);}
  assert.throws(()=>api.edit.preview(request,op.referenceRequired?reference:undefined),e=>e===sentinel,request.operation);
  assert(admitted,request.operation+' reached public adapter');assert.equal(host.view(),base);assert.equal(host.history().undo,0);
 }
 assert.equal(seen.size,manifest.operations.length);
 const scaledRequest={operation:'asset-instantiate',definitionId:b.id,x:300,y:300,angleDegrees:37,scale:1.05};assert(nwManifestAccepts(manifest.operations.find(op=>op.operation==='asset-instantiate').requestSchema,scaledRequest));assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,scaledRequest));admitted=null;assert.throws(()=>api.edit.preview(scaledRequest),e=>e===sentinel);assert.equal(admitted.scale,1.05);assert.equal(host.view(),base);assert.equal(host.history().undo,0);
 const frontageRequest={...scaledRequest,frontage:{polygonIndex:0,edgeIndex:2}};assert(nwManifestAccepts(manifest.operations.find(op=>op.operation==='asset-instantiate').requestSchema,frontageRequest));assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,frontageRequest));admitted=null;assert.throws(()=>api.edit.preview(frontageRequest),e=>e===sentinel);assert.deepEqual(admitted.frontage,frontageRequest.frontage);assert.equal(host.view(),base);assert.equal(host.history().undo,0);
});

test('Royal Archives: representative actual response shapes match the manifest',()=>{
 const {api}=fixture(),m=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.75.0/manifest.json',import.meta.url),'utf8'));
 const shape=(name,v)=>{const expected=m.responses[name];assert(v&&typeof v==='object',name);for(const field of Object.keys(expected.fields))assert(Object.hasOwn(v,field),name+'.'+field);for(const field of Object.keys(v))assert(Object.hasOwn(expected.fields,field)||Object.hasOwn(expected.optional||{},field),name+' undocumented '+field);};
 const before=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0],v=api.world.getVertexSnapshot();shape('Snapshot',before);shape('Entity',p);shape('VertexSnapshot',v);shape('Reference',v.reference);shape('History',api.edit.history());shape('Journal',api.edit.diagnosticJournal());
 const q={operation:'translate',targetId:p.id,dx:1,dy:0};const canceled=api.edit.preview(q);shape('Review',canceled);for(const effect of canceled.effects)shape('Effect',effect);shape('CancelReceipt',api.edit.cancel(canceled.reviewId));
 const r=api.edit.preview(q);shape('Attempt',api.edit.lastAttempt());const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id));shape('Receipt',receipt);shape('History',receipt.history);shape('Attempt',api.edit.lastAttempt());
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),error=>{shape('Diagnostic',error.diagnostic);return error.diagnostic.code==='STALE_REVIEW';});
 shape('Receipt',api.edit.undo());shape('Receipt',api.edit.redo());
});

test('RS-02 checks UTF-8 payload boundaries and refuses ambiguous or unverified local recovery',()=>{
 const {host}=fixture(),archive=JSON.parse(new TextDecoder().decode(host.save()));
 archive.project.world.name='港湾 · Île';
 const encoded=new TextEncoder().encode(JSON.stringify(archive));
 const store=new Map(),keys=[NW_CHECKPOINT_KEY,NW_CHECKPOINT_ALTERNATE_KEY];
 let writes=0;
 const storage={getItem:key=>store.get(key)??null,setItem:(key,value)=>{writes++;store.set(key,value);}};
 const slot=nwCreateRecoverySlot(()=>storage);
 assert.equal(NW_CHECKPOINT_LIMIT,1048576);
 for(const size of [1048575,1048576,1048577]){
  const bytes=new Uint8Array(size).fill(32);bytes.set(encoded);
  assert.equal(nwDecodeNativeDocument(bytes).document.project.world.name,archive.project.world.name);
  if(size<=NW_CHECKPOINT_LIMIT){
   const {generation}=slot.write(bytes);
   assert.equal(generation,size-1048574);
   assert.equal(store.get(keys[generation-1]),'mappo-recovery-v2:'+generation+'\n'+new TextDecoder().decode(bytes));
   assert.deepEqual(slot.read(),bytes);
   if(generation===1)assert.throws(()=>slot.readInfo(true),/No previous/);
  }else{
   const before=[...store];
   assert.throws(()=>slot.write(bytes),/exceeds local limit/);assert.deepEqual([...store],before);
  }
 }
 const before=[...store],get=storage.getItem;
 storage.getItem=k=>{if(k===keys[1])throw Error('denied');return get(k);};
 assert.throws(()=>slot.write(encoded),/denied/);assert.equal(writes,2);assert.deepEqual([...store],before);
 storage.getItem=get;
 store.set(keys[0],get(keys[1]));assert.throws(()=>slot.read(),/Ambiguous/);
 assert.throws(()=>slot.write(encoded),/Ambiguous/);assert.equal(writes,2);
 store.set(...before[0]);
 storage.setItem=()=>{};assert.throws(()=>slot.write(encoded),/verification/);
 assert.deepEqual([...store],before);
 store.set(keys[1],'mappo-recovery-v2:02\n'+JSON.stringify(archive));
 assert.equal(slot.readInfo().source,'fallback');assert.equal(slot.readInfo().generation,1);
});

test('Royal Embassy keeps previews detached, honors locks and replaces only the exact approved town',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const {api}=nwCreatePlaygroundSession(),w=api.world;
 const contract=w.getGenerationContract(),p=structuredClone(contract.presets.village);
 assert(Object.isFrozen(contract.presets.hearth.settings));
 assert.equal(w.getGenerationPreset(),null);
 w.generate({name:'Original',preset:'small',seed:8,replace:true});
 const original=w.getSnapshot(),events=[];
 api.events.on('worldChanged',e=>events.push(e.reason));
 p.labels=true;p.locks.roads=p.seed;
 const text=JSON.stringify(p),info=w.inspectGenerationPreset({text});
 assert.deepEqual(info.preset,p);assert(Object.isFrozen(info.preset.locks));
 const shuffled=w.randomizeGenerationPreset({text,action:'shuffle',layer:'all'});
 assert.equal(shuffled.preset.settings.pattern,p.settings.pattern);
 assert.equal(w.randomizeGenerationPreset({text,action:'reroll',layer:'all'}).effectiveSeeds.roads,p.seed);
 assert.throws(()=>w.randomizeGenerationPreset({text,action:'shuffle',layer:'roads'}));
 const review=api.edit.preview({operation:'junction-create',x:250,y:250});
 const a=w.previewGeneration({text});
 assert.equal(a.summary.buildings,18);
 assert(Object.isFrozen(a.summary.districts));
 assert.deepEqual(w.getSnapshot(),original);
 api.edit.cancel(review.reviewId);
 assert.equal(w.cancelGeneration({previewId:a.previewId}),true);
 assert.throws(()=>w.applyGeneration({previewId:a.previewId,replace:true}),e=>e.diagnostic.code==='STALE_REVIEW');
 const b=w.previewGeneration({text}),c=w.previewGeneration({text});
 assert.throws(()=>w.applyGeneration({previewId:b.previewId,replace:true}));
 assert.throws(()=>w.applyGeneration({previewId:c.previewId,replace:false}),e=>e.diagnostic.code==='CONSENT_REQUIRED');
 assert.throws(()=>w.generate({text,replace:false}),e=>e.diagnostic.code==='CONSENT_REQUIRED');
 for(const invalid of ['{}','{',JSON.stringify({...p,seed:-2}),JSON.stringify({...p,locks:{roads:1.2}})])
  assert.throws(()=>w.previewGeneration({text:invalid}),e=>e.diagnostic.code==='INVALID_INPUT');
 assert.throws(()=>w.previewGeneration({get text(){throw Error('must never execute');}}),/invalid request field/);
 await Promise.resolve();assert.deepEqual(events,[]);
 assert.equal(w.applyGeneration({previewId:c.previewId,replace:true}).reason,'generate');
 assert.deepEqual(w.getSnapshot().project,JSON.parse(c.archive).project);
 assert.deepEqual(JSON.parse(w.getGenerationPreset()),p);
 await Promise.resolve();assert.deepEqual(events,['generate']);
 const stale=w.previewGeneration({text});
 const r=api.edit.preview({operation:'junction-create',x:1500,y:1500});api.edit.apply(r.reviewId,r.effects.map(x=>x.id));
 assert.throws(()=>w.applyGeneration({previewId:stale.previewId,replace:true}),e=>e.diagnostic.code==='STALE_REVIEW');
 w.reset({replace:true});
 const norm=o=>JSON.stringify(o).replace(/[a-f0-9]{32}/g,'ID');
 assert.equal(norm(w.getSnapshot().project),norm(JSON.parse(c.archive).project));
 assert.notEqual(w.getSnapshot().project.world.id,JSON.parse(c.archive).project.world.id);
 w.generate({text,replace:true});assert.equal(w.getEntities('building').length,18);
 w.importArchive({text:c.archive,replace:true});
 assert.equal(w.getGenerationPreset(),null);assert.throws(()=>w.reset({replace:true}));
});

test('Heart of the Realm preserves competing anchors, exact consent and recipe replay',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Original',preset:'small',seed:8,replace:true});
 const preset=structuredClone(w.getGenerationContract().presets.hearth);
 const p={...preset,formatVersion:4,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[10,50],strength:100},{kind:'castle',position:[90,50],strength:100}]};
 const original=w.getSnapshot().project;
 const text=JSON.stringify(p);
 assert.deepEqual(w.inspectGenerationPreset({text}).preset,p);
 for(const change of [q=>q.generator=2,q=>q.formatVersion=3,q=>q.hearts.pop(),q=>q.hearts=null,
  q=>q.hearts[0].kind='constructor',q=>q.hearts[1].strength=201,q=>q.hearts[0].strength=0,
  q=>q.hearts[0].position=[-1,2],q=>q.hearts[1].position=[2.1,0],q=>q.hearts[0].extra=true]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>w.previewGeneration({text:JSON.stringify(q)}),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 for(const action of ['reroll','shuffle']){
  const next=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
  assert.equal(next.settings.centers,2);assert.deepEqual(next.hearts,p.hearts);
 }
 const counts=[25,100,200].map(strength=>{
  const q=structuredClone(p);q.hearts[0].strength=strength;
  const {centers}=w.previewGeneration({text:JSON.stringify(q)}).summary;
  assert(centers[0].x<centers[1].x);
  assert.equal(centers[0].population+centers[1].population,p.settings.target);
  return centers[0].population;
 });
 assert(counts[0]<counts[1]&&counts[1]<counts[2]);
 const trial=w.previewGeneration({text});
 assert.deepEqual(w.getSnapshot().project,original);
 assert.throws(()=>w.applyGeneration({previewId:trial.previewId,replace:false}));
 w.applyGeneration({previewId:trial.previewId,replace:true});
 const doc=JSON.parse(trial.archive);
 assert.deepEqual(w.getSnapshot().project,doc.project);
 assert(!Object.hasOwn(doc,'hearts'));
 assert.deepEqual(JSON.parse(w.getGenerationPreset()),p);
 w.reset({replace:true});
 const norm=o=>JSON.stringify(o).replace(/[a-f0-9]{32}/g,'ID');
 assert.equal(norm(w.getSnapshot().project),norm(doc.project));
});

test('King’s Highways keeps the route plan in v5 and applies the exact editable roads',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const before=w.getSnapshot().project;
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:5,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  highways:{exits:['east','west'],alignment:80}};
 const text=JSON.stringify(p);
 assert.deepEqual(w.inspectGenerationPreset({text}).preset,p);
 for(const change of [q=>q.formatVersion=4,q=>delete q.highways,q=>delete q.hearts,q=>q.highways.alignment=101,
  q=>q.highways.alignment=0.1,q=>q.highways.exits=['north','north'],q=>q.highways.exits=['side'],
  q=>q.highways.exits=null,q=>q.highways.extra=true,q=>q.advanced.highways=q.highways]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>w.previewGeneration({text:JSON.stringify(q)}),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 for(const action of ['reroll','shuffle']){
  const q=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
  assert.equal(q.formatVersion,5);assert.deepEqual(q.highways,p.highways);
 }
 const trial=w.previewGeneration({text}),h=trial.summary.highways;
 assert.deepEqual(h.exits.map(e=>e.direction),['east','west']);
 assert.equal(h.centers.length,2);assert(Object.isFrozen(h.lines));
 assert.deepEqual(before,w.getSnapshot().project);
 const archive=JSON.parse(trial.archive);
 assert.equal(archive.project.world.entities.filter(e=>e.kind==='road').length,trial.summary.streets);
 assert(!trial.archive.includes('"highways":'));
 w.applyGeneration({previewId:trial.previewId,replace:true});
 assert.deepEqual(archive.project,w.getSnapshot().project);
 assert.deepEqual(JSON.parse(w.getGenerationPreset()),p);
 const norm=obj=>JSON.stringify(obj).replace(/[a-f0-9]{32}/g,'NS');
 w.reset({replace:true});assert.equal(norm(archive.project),norm(w.getSnapshot().project));
 delete p.highways;p.formatVersion=4;
 assert(!Object.hasOwn(w.previewGeneration({text:JSON.stringify(p)}).summary,'highways'));
});

test('Forgotten Streets v6 preserves frontage, optional highways and reset',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:6,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  forgotten:{circulation:100,alleys:true,footpaths:true,trim:true}};
 Object.assign(p.settings,{pattern:'grid',target:112});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 for(const change of [q=>q.formatVersion=4,q=>delete q.forgotten,q=>delete q.hearts,q=>q.forgotten.circulation=101,
  q=>q.forgotten.circulation=0.1,q=>q.forgotten.trim=1,q=>delete q.forgotten.alleys,q=>q.highways=null,
  q=>q.forgotten.extra=true,q=>q.advanced.forgotten=q.forgotten]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 for(const highways of [null,{exits:['east','west'],alignment:80}]){
  if(highways)p.highways=highways;
  const text=JSON.stringify(p);
  assert.deepEqual(w.inspectGenerationPreset({text}).preset,p);
  for(const action of ['reroll','shuffle']){
   const q=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
   assert.equal(q.formatVersion,6);assert.deepEqual(q.forgotten,p.forgotten);
  }
  const lean=preview({...p,forgotten:{circulation:0,alleys:false,footpaths:false,trim:false}});
  assert.equal(lean.summary.forgotten.meters,0);assert.equal(lean.summary.forgotten.lines.length,0);
  const trial=preview(p),f=trial.summary.forgotten;
  assert.equal(trial.summary.streets-lean.summary.streets,f.shortcuts);
  assert(f.removed>0&&f.alleys>0&&f.shortcuts>0&&f.meters>0);
  assert.deepEqual(trial.summary.highways,lean.summary.highways);
  assert(!trial.archive.includes('"forgotten":'));
  w.applyGeneration({previewId:trial.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),p);
  const norm=obj=>JSON.stringify(obj).replace(/[a-f0-9]{32}/g,'NS');
  w.reset({replace:true});assert.equal(norm(JSON.parse(trial.archive).project),norm(w.getSnapshot().project));
 }
});

test('Organic Frontier v7 preserves drawn bounds, open budgets, optional road layers and reset',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:7,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  frontier:{taper:85,clusters:3,gaps:100}};
 Object.assign(p.settings,{pattern:'organic',target:120,openPercent:20});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 for(const change of [q=>q.formatVersion=4,q=>delete q.frontier,q=>delete q.hearts,q=>q.frontier.taper=101,
  q=>q.frontier.gaps=-1,q=>q.frontier.clusters=1.5,q=>q.frontier.clusters=5,q=>q.forgotten=null,
  q=>q.frontier.extra=true,q=>q.advanced.frontier=q.frontier]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 const plain=preview({...p,frontier:{taper:0,clusters:0,gaps:0}});
 assert.equal(plain.summary.frontier.commons.length,0);assert.equal(plain.summary.frontier.outposts.length,0);
 for(const flags of [0,1,2,3]){
  if(flags&1)p.highways={exits:['east','west'],alignment:80};else delete p.highways;
  if(flags&2)p.forgotten={circulation:50,alleys:true,footpaths:true,trim:true};
  if(flags===3){
   p.advanced.shape='drawn';p.advanced.outline=[[5,5],[95,5],[95,50],[65,50],[65,95],[5,95]];
  }
  const text=JSON.stringify(p);
  assert.deepEqual(w.inspectGenerationPreset({text}).preset,p);
  for(const action of ['reroll','shuffle']){
   const q=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
   assert.equal(q.formatVersion,7);assert.deepEqual(q.frontier,p.frontier);
  }
  const trial=preview(p),f=trial.summary.frontier;
  assert.equal(!!trial.summary.highways,!!(flags&1));assert.equal(!!trial.summary.forgotten,!!(flags&2));
  assert.equal(trial.summary.openSites,30);
  assert.equal(f.commons.reduce((a,b)=>a+b.sites,0),30);assert(f.outposts.length>0);
  if(flags===3)assert.equal(f.boundary.length,6);
  assert(!trial.archive.includes('"frontier":'));
  w.applyGeneration({previewId:trial.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),p);
  const norm=obj=>JSON.stringify(obj).replace(/[a-f0-9]{32}/g,'NS');
  w.reset({replace:true});assert.equal(norm(JSON.parse(trial.archive).project),norm(w.getSnapshot().project));
 }
});

test('Landholders v8 surveys parcels without moving roads, supports all realism layers and replays',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:8,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  landholders:{street:80,contrast:90,division:75,corners:true}};
 Object.assign(p.settings,{pattern:'grid',target:96});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 for(const change of [q=>q.formatVersion=4,q=>delete q.landholders,q=>delete q.hearts,q=>q.landholders.street=101,
  q=>q.landholders.division=-1,q=>q.landholders.contrast=1.5,q=>q.landholders.corners=1,q=>q.frontier=null,
  q=>q.landholders.extra=true,q=>q.advanced.landholders=q.landholders]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 const norm=obj=>JSON.stringify(obj).replace(/[a-f0-9]{32}/g,'NS');
 const topology=trial=>norm(JSON.parse(trial.archive).project.world.entities.filter(e=>['road','junction'].includes(e.kind)));
 const initial=preview(p);
 assert(initial.summary.landholders.corners>0);
 for(const key of ['street','division','contrast','corners']){
  const changed=preview({...p,landholders:{...p.landholders,[key]:key==='corners'?false:0}});
  assert.equal(topology(initial),topology(changed));
  assert.notEqual(norm(changed.summary.landholders.parcels),norm(initial.summary.landholders.parcels));
  if(key==='corners')assert.equal(changed.summary.landholders.corners,0);
 }
 for(let flags=0;flags<8;flags++){
  const q=structuredClone(p);
  if(flags&1)q.highways={exits:['east','west'],alignment:80};
  if(flags&2)q.forgotten={circulation:50,alleys:true,footpaths:true,trim:true};
  if(flags&4)q.frontier={taper:80,gaps:100,clusters:2};
  const text=JSON.stringify(q);
  assert.deepEqual(w.inspectGenerationPreset({text}).preset,q);
  const trial=preview(q);
  assert(!trial.archive.includes('"landholders":'));
  assert.equal(trial.summary.landholders.parcels.length,JSON.parse(trial.archive).project.world.entities.filter(e=>e.kind==='parcel').length);
  if(flags!==7)continue;
  for(const action of ['reroll','shuffle']){
   const varied=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
   assert.equal(varied.formatVersion,8);assert.deepEqual(varied.landholders,p.landholders);
  }
  const ready=preview(q);
  w.applyGeneration({previewId:ready.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(JSON.parse(ready.archive).project),norm(w.getSnapshot().project));
 }
});

test('Master Builders v9 controls preserve streets, parcels, explicit forms and replay',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:9,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  builders:{setback:50,alignment:0,variety:100,fill:75},places:[]};
 Object.assign(p.settings,{pattern:'organic',target:72,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 for(const change of [q=>q.formatVersion=4,q=>delete q.builders,q=>delete q.hearts,q=>q.builders.setback=101,
  q=>q.builders.alignment=-1,q=>q.builders.variety=1.5,q=>q.builders.fill=true,q=>q.landholders=null,
  q=>q.builders.extra=true,q=>q.advanced.builders=q.builders]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 const norm=obj=>JSON.stringify(obj).replace(/[a-f0-9]{32}/g,'NS');
 const geometry=(trial,kinds)=>norm(JSON.parse(trial.archive).project.world.entities.filter(e=>kinds.includes(e.kind)));
 const initial=preview(p),fixed=['road','junction','parcel'];
 assert(initial.summary.builders.some(b=>b.angle));
 for(const [key,value] of Object.entries({setback:0,alignment:100,variety:0,fill:0})){
  const trial=preview({...p,builders:{...p.builders,[key]:value}});
  assert.equal(geometry(initial,fixed),geometry(trial,fixed));
  assert.notEqual(geometry(initial,['building']),geometry(trial,['building']));
  if(key==='alignment')assert(trial.summary.builders.every(b=>!b.angle&&!b.bend));
 }
 const specified=preview({...p,settings:{...p.settings,form:'U'}});
 assert(specified.summary.builders.every(b=>b.kind==='U'));
 for(let flags=0;flags<16;flags++){
  const q=structuredClone(p);
  if(flags&1)q.highways={exits:['east','west'],alignment:80};
  if(flags&2)q.forgotten={circulation:50,alleys:true,footpaths:true,trim:true};
  if(flags&4)q.frontier={taper:80,gaps:100,clusters:2};
  if(flags&8)q.landholders={street:80,contrast:90,division:75,corners:true};
  const text=JSON.stringify(q);
  assert.deepEqual(w.inspectGenerationPreset({text}).preset,q);
  const trial=preview(q);
  assert(!trial.archive.includes('"builders":'));
  assert.equal(trial.summary.builders.length,q.settings.target);
  if(flags!==15)continue;
  for(const action of ['reroll','shuffle']){
   const varied=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
   assert.equal(varied.formatVersion,9);assert.deepEqual(varied.builders,p.builders);
  }
  const ready=preview(q);
  w.applyGeneration({previewId:ready.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(JSON.parse(ready.archive).project),norm(w.getSnapshot().project));
 }
});

test('Turning a front keeps the original station and meets both faces squarely',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:9,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  builders:{setback:0,alignment:100,variety:100,fill:100},places:[]};
 Object.assign(p.settings,{pattern:'organic',target:72,form:'mixed'});
 const preview=()=>w.previewGeneration({text:JSON.stringify(p)});
 const straight=preview();
 p.builders.alignment=0;
 const angled=preview();
 assert.deepEqual(angled.summary.builders.map(b=>b.street),straight.summary.builders.map(b=>b.street));
 const {entities,relations}=JSON.parse(angled.archive).project.world;
 const byId=new Map(entities.map(e=>[e.id,e]));
 const providers=new Map(relations.filter(r=>r.kind==='access-binding').map(r=>[r.sourceId,r.targetId]));
 let checked=0;
 for(const b of angled.summary.builders){
  if(!b.bend)continue;
  const {rotation}=byId.get(b.id).geometry.transform;
  const [door,bend,street]=byId.get(providers.get(b.id)).geometry.points;
  const orthogonal=(a,z,heading)=>Math.abs((z.x-a.x)*Math.cos(heading)+(z.y-a.y)*Math.sin(heading));
  assert(orthogonal(door,bend,rotation)<1e-7);
  // Reported angles are rounded to hundredths of a degree.
  assert(orthogonal(bend,street,rotation-b.angle*Math.PI/180)<.0005);
  assert(orthogonal(door,street,rotation)>.001);
  checked++;
 }
 assert(checked>0);
});

test('Living Quarters v10 changes district character while preserving quotas and replay',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:10,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  builders:{setback:50,alignment:0,variety:100,fill:75},places:[]};
 Object.assign(p.settings,{pattern:'organic',target:72,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 p.quarters={identity:100,transition:100,lanes:true};
 for(const change of [q=>q.formatVersion=9,q=>delete q.quarters,q=>delete q.hearts,q=>q.quarters.identity=101,
  q=>q.quarters.transition=-1,q=>q.quarters.identity=1.5,q=>q.quarters.lanes=0,q=>q.quarters.extra=true]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 const norm=obj=>JSON.stringify(obj).replace(/[a-f0-9]{32}/g,'NS');
 const mixed=preview(p),sharp=preview({...p,quarters:{...p.quarters,transition:0}});
 assert(mixed.summary.quarters.transitions.length>0);
 assert.deepEqual(sharp.summary.quarters.transitions,[]);
 assert.deepEqual(mixed.summary.districts,sharp.summary.districts);
 assert.notEqual(norm(JSON.parse(mixed.archive).project),norm(JSON.parse(sharp.archive).project));
 const single=mode=>preview({...p,settings:{...p.settings,mode}});
 const merchant=single('merchant'),noble=single('noble'),artisan=single('artisan');
 const mean=t=>t.summary.builders.reduce((n,b)=>n+b.setback,0)/p.settings.target;
 assert(mean(merchant)<mean(noble));
 assert(artisan.summary.quarters.lanes.length>0);
 assert.equal(merchant.summary.quarters.transitions.length,0);
 const quota=preview({...p,advanced:{...p.advanced,districts:{artisan:50,noble:50},forms:{U:50,T:50}}});
 assert.deepEqual(quota.summary.districts.map(d=>d.count).filter(Boolean),[36,36]);
 assert.equal(quota.summary.builders.filter(b=>b.kind==='U').length,36);
 const old={...p,formatVersion:9};delete old.quarters;
 const neutral=preview({...p,quarters:{identity:0,transition:100,lanes:false}});
 assert.equal(norm(JSON.parse(neutral.archive).project),norm(JSON.parse(preview(old).archive).project));
 for(let flags=0;flags<32;flags++){
  const q=structuredClone(p);
  if(!(flags&16))delete q.builders;
  if(flags&1)q.highways={exits:['east','west'],alignment:80};
  if(flags&2)q.forgotten={circulation:50,alleys:true,footpaths:true,trim:true};
  if(flags&4)q.frontier={taper:80,gaps:100,clusters:2};
  if(flags&8)q.landholders={street:80,contrast:90,division:75,corners:true};
  const text=JSON.stringify(q);
  assert.deepEqual(w.inspectGenerationPreset({text}).preset,q);
  const trial=preview(q);
  assert(!trial.archive.includes('"quarters":'));
  assert(trial.summary.quarters);
  if(flags!==31)continue;
  for(const action of ['reroll','shuffle']){
   const varied=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
   assert.equal(varied.formatVersion,10);assert.deepEqual(varied.quarters,p.quarters);
  }
  const ready=preview(q);
  w.applyGeneration({previewId:ready.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(JSON.parse(ready.archive).project),norm(w.getSnapshot().project));
 }
});

test('Property survey resolves Classic lots from either endpoint without changing the world',()=>{
 const {api}=fixture(),w=api.world;
 w.generate({name:'Survey',preset:'small',seed:42,replace:true});
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.75.0/manifest.json',import.meta.url),'utf8'));
 const shape=manifest.responses[manifest.methods['world.getPropertySurvey'].returns];
 const before=w.getSnapshot(),houses=w.getEntities('building');
 assert(houses.length);
 for(const h of houses){
  const q=w.getPropertySurvey(h.id);
  assert.equal(q.status,'surveyed');
  for(const field of Object.keys(shape.fields))assert(Object.hasOwn(q,field));
  for(const field of Object.keys(q))assert(Object.hasOwn(shape.fields,field)||Object.hasOwn(shape.optional,field));
  assert.deepEqual(q.selection,[q.parcelId,h.id]);
  assert.deepEqual(q,w.getPropertySurvey(q.parcelId));
  assert(Object.isFrozen(q.selection));
  assert(q.front&&q.buildings[0].roadId);
  assert(q.open<=q.area&&q.clearSpan*q.clearSpan<=q.open);
 }
 assert.throws(()=>w.getPropertySurvey(w.getEntities('road')[0].id));
 assert.deepEqual(w.getSnapshot(),before);
});

test('Property survey handles multiple structures, holes, ambiguous lots, water, access and reassessment',async()=>{
 const {nwPropertySurvey}=await import('../src/native/property-survey.js');
 const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const area=(kind,id,...args)=>({kind,id,geometry:{kind:'area',polygons:[{outer:rect(...args),holes:[]}]}});
 const land=area('parcel','lot',0,0,30,30);
 land.geometry.polygons[0].holes.push(rect(22,22,3,3).reverse());
 const main=area('building','home',10,7,8,10),barn=area('building','barn',1,17,8,12);
 const shed=area('building','shed',21,7,3,3);
 const entities=[land,main,barn,shed,area('building','cross',28,8,4,4),area('building','wet',22.5,22.5,1,1),
  area('waterBody','pond',20,12,6,5),{kind:'accessPath',id:'path',payload:{width:2},geometry:{points:[{x:14,y:7},{x:14,y:0}]}}];
 const project={world:{entities,relations:[{kind:'access-binding',sourceId:'home',targetId:'path'}]}};
 const survey=id=>nwPropertySurvey(project,id,1);
 const q=survey('lot');
 assert.deepEqual(q.selection,['lot','home','barn','shed']);
 assert.deepEqual(q.buildings.map(b=>b.role),['principal','secondary','auxiliary']);
 assert.deepEqual(q.excluded,[{id:'cross',reason:'crosses boundary'}]);
 assert.equal(survey('wet').status,'unassigned');
 assert.deepEqual(q.front,{x:0,y:-1});
 assert(q.zones.front&&q.zones.side&&q.zones.rear);
 for(const {x,y} of q.cells){
  assert(!(x>=20&&x<=26&&y>=12&&y<=17));
  assert(!(x>=13&&x<=15&&y<=7));
  assert(!(x>=22&&x<=25&&y>=22&&y<=25));
 }
 entities.reverse();
 assert.deepEqual(survey('home').selection,q.selection);
 entities.push(area('parcel','overlap',20,6,6,6));
 assert.equal(survey('shed').status,'ambiguous');
 assert(!survey('lot').selection.includes('shed'));
 entities.pop();shed.geometry.polygons[0].outer=rect(31,1,2,2);
 assert.equal(survey('shed').status,'unassigned');
 assert.deepEqual(survey('lot').selection,['lot','home','barn']);
});

test('Property survey selection supports approved group movement, undo and redo',()=>{
 const {api}=fixture(),w=api.world;
 w.generate({name:'Survey',preset:'small',seed:42,replace:true});
 const id=w.getEntities('building')[0].id;
 const before=w.getSnapshot(),q=w.getPropertySurvey(id);
 const review=api.edit.preview({operation:'group-translate',targetIds:q.selection,dx:1,dy:0,allowClearance:true});
 assert.deepEqual(before,w.getSnapshot());
 api.edit.apply(review.reviewId,apiApprove(review));
 const after=w.getSnapshot();
 assert.deepEqual(w.getPropertySurvey(id).selection,q.selection);
 assert.equal(after.project.world.entities.find(e=>e.id===id).geometry.transform.x,
  before.project.world.entities.find(e=>e.id===id).geometry.transform.x+1);
 api.edit.undo();assert.deepEqual(w.getSnapshot().project,before.project);
 api.edit.redo();assert.deepEqual(w.getSnapshot().project,after.project);
});

test('Property survey restores membership from archives and dispatches individual and collective selections',async()=>{
 const {nwShowPropertySurvey}=await import('../src/native/preview-property.js');
 const {api}=fixture(),w=api.world;
 w.generate({name:'Household',preset:'small',seed:42,replace:true});
 const id=w.getEntities('building')[0].id,q=w.getPropertySurvey(id);
 const text=w.exportArchive();
 w.importArchive({text,replace:true});
 assert.deepEqual(w.getPropertySurvey(id).selection,q.selection);
 const project=w.getSnapshot().project;
 const nodes=[],selected=[];
 const ctx=new Proxy({},{get:()=>()=>{}});
 const doc={body:{append(){}},createElement(tag){
  const el={tag,style:{},append(){},setAttribute(){},getContext:()=>ctx,showModal(){this.open=true;},close(){this.onclose();},remove(){this.open=false;}};
  nodes.push(el);return el;
 }};
 for(const label of ['principal','Parcel','Select property']){
  nodes.length=0;nwShowPropertySurvey(doc,project,id,0,ids=>selected.push(ids));
  assert(nodes[0].open);
  nodes.find(e=>e.tag==='button'&&e.textContent.startsWith(label)).onclick();
  assert(!nodes[0].open);
 }
 assert.deepEqual(selected,[[id],[q.parcelId],q.selection]);
});

test('Master Masons v11 fits all families, honors fixed footprints and replays 64 option sets',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:11,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],
  builders:{setback:0,alignment:0,variety:100,fill:100},places:[]};
 Object.assign(p.settings,{pattern:'organic',target:72,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 const {NW_MASON_NAMES}=await import('../src/native/engine/town-generator.js');
 p.masons={complexity:100,variety:100,family:'auto'};
 const norm=obj=>JSON.stringify(obj).replace(/[a-f0-9]{32}/g,'NS');
 for(const change of [q=>q.formatVersion=10,q=>delete q.masons,q=>delete q.hearts,q=>q.masons.complexity=101,
  q=>q.masons.variety=-1,q=>q.masons.extra=true,q=>q.masons.family='constructor',q=>q.masons.complexity=1.5]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 Object.assign(p.settings,{mode:'noble',frontage:100,depth:100});
 p.advanced.scale=120;
 const base=preview(p),legacy=preview((({masons,...rest})=>({...rest,formatVersion:9}))(p));
 assert.equal(base.summary.masons.length,p.settings.target);
 const fixed=t=>norm(JSON.parse(t.archive).project.world.entities.filter(e=>e.kind!=='building'));
 assert.equal(fixed(base),fixed(legacy));
 const families=Object.keys(NW_MASON_NAMES);
 assert(families.length>=16);
 for(const family of families){
  const t=preview({...p,masons:{...p.masons,family}});
  const rows=t.summary.masons,world=JSON.parse(t.archive).project.world;
  assert(rows.some(b=>b.family===family),family);
  const ids=new Map(world.entities.map(e=>[e.id,e]));
  for(const b of rows){
   assert.equal(b.simplified,b.family!==family);
   const poly=ids.get(b.id).geometry.polygons[0];
   assert.equal(poly.holes.length,b.family==='court'?1:b.family==='twin'?2:0);
   for(const ring of [poly.outer,...poly.holes])for(const [i,a] of ring.entries()){
    const c=ring[(i+1)%ring.length];
    assert(Math.hypot(c.x-a.x,c.y-a.y)>1.25);
   }
  }
 }
 const simple=preview({...p,masons:{...p.masons,complexity:0}});
 assert(simple.summary.masons.every(b=>b.family==='rectangle'));
 assert.notEqual(norm(JSON.parse(simple.archive).project),norm(JSON.parse(base.archive).project));
 const small=preview({...p,advanced:{...p.advanced,scale:60},masons:{...p.masons,family:'twin'}});
 assert(small.summary.masons.some(b=>b.simplified));
 const custom=preview({...p,advanced:{...p.advanced,forms:{T:50,U:50}}});
 assert.equal(custom.summary.masons.length,0);
 assert.equal(custom.summary.builders.filter(b=>b.kind==='U').length,36);
 assert.equal(preview({...p,settings:{...p.settings,form:'L'}}).summary.masons.length,0);
 p.settings.target=18;p.settings.mode='mixed';p.advanced.scale=100;
 for(let flags=0;flags<64;flags++){
  const q=structuredClone(p);
  if(flags&32)q.quarters={identity:80,transition:50,lanes:true};
  if(!(flags&16))delete q.builders;
  if(flags&1)q.highways={exits:['east','west'],alignment:80};
  if(flags&2)q.forgotten={circulation:50,alleys:true,footpaths:true,trim:true};
  if(flags&4)q.frontier={taper:80,gaps:100,clusters:2};
  if(flags&8)q.landholders={street:80,contrast:90,division:75,corners:true};
  const text=JSON.stringify(q);
  assert.deepEqual(w.inspectGenerationPreset({text}).preset,q);
  const trial=preview(q);
  assert(!trial.archive.includes('"masons":'));
  assert(trial.summary.masons.length===q.settings.target);
  if(flags!==63)continue;
  for(const action of ['reroll','shuffle']){
   const varied=w.randomizeGenerationPreset({text,action,layer:'all'}).preset;
   assert.equal(varied.formatVersion,11);assert.deepEqual(varied.masons,p.masons);
  }
  const ready=preview(q);
  w.applyGeneration({previewId:ready.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(JSON.parse(ready.archive).project),norm(w.getSnapshot().project));
 }
});

test('The Household v12 keeps a distinct functional route for both doors and replays property membership',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:12,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:110,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:[15,35],strength:110},{kind:'castle',position:[85,65],strength:90}],places:[],household:{kind:'auto',share:100,labels:true}};
 Object.assign(p.settings,{pattern:'organic',target:36,centers:2,mode:'noble',frontage:100,depth:100,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 const norm=o=>JSON.stringify(o).replace(/[a-f0-9]{32}/g,'NS');
 for(const change of [q=>q.formatVersion=11,q=>delete q.household,q=>delete q.hearts,q=>q.household.share=101,
  q=>q.household.share=-1,q=>q.household.extra=true,q=>q.household.kind='constructor',q=>q.household.share=1.5,
  q=>q.household.labels=1,q=>q.masons={family:'bad',complexity:1,variety:1}]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 const prior=structuredClone(p);delete prior.household;prior.formatVersion=4;
 const plain=preview(prior),off=preview({...p,household:{...p.household,share:0}});
 assert.equal(norm(JSON.parse(plain.archive).project),norm(JSON.parse(off.archive).project));
 for(const kind of ['shed','workshop','stable','cottage','auto']){
  const q=structuredClone(p);
  q.household.kind=kind;q.household.labels=kind!=='stable';
  if(kind==='auto')q.masons={family:'auto',complexity:80,variety:90};
  const trial=preview(q),{summary}=trial,rows=summary.household.properties;
  assert(rows.length>0,kind);assert.equal(new Set(rows.map(r=>r.parcelId)).size,rows.length);
  assert.equal(summary.principalBuildings,36);assert.equal(summary.buildings,36+rows.length);
  const project=JSON.parse(trial.archive).project;
  const entities=new Map(project.world.entities.map(e=>[e.id,e]));
  const bindings=new Map(project.world.relations.filter(r=>r.kind==='access-binding').map(r=>[r.sourceId,r.targetId]));
  const paths=new Set(bindings.values());
  assert.equal(paths.size,summary.buildings);
  for(const b of rows){
   if(kind!=='auto')assert.equal(b.kind,kind);
   const main=entities.get(b.principalId),extra=entities.get(b.id);
   assert.equal(!!extra.payload.label,q.household.labels&&b.kind!=='stable');
   assert.equal(extra.payload.functionalClass,'access-required');
   assert.equal(bindings.get(b.id),b.pathId);
   const a=entities.get(bindings.get(main.id)).geometry.points,z=entities.get(b.pathId).geometry.points;
   assert.deepEqual(a.at(-1),z.at(-1));assert.notDeepEqual(a[0],z[0]);
   const {x,y,rotation}=main.geometry.transform;
   const dx=(b.x-x)*Math.cos(rotation)+(b.y-y)*Math.sin(rotation);
   const edge=Math.max(...main.geometry.polygons[0].outer.map(v=>Math.sign(dx)*v.x));
   const half=extra.geometry.polygons[0].outer[1].x;
   assert(Math.abs(dx)-half-edge>=b.gap-.00002);
  }
  w.applyGeneration({previewId:trial.previewId,replace:true});
  for(const b of rows.slice(0,3)){
   const report=w.getPropertySurvey(b.id);
   assert.equal(report.parcelId,b.parcelId);
   assert.deepEqual(report.buildings.map(h=>h.id),[b.principalId,b.id]);
   assert.equal(report.buildings[0].roadId,report.buildings[1].roadId);
   assert.equal(report.selection.length,3);
  }
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(w.getSnapshot().project),norm(project));
 }
});

test('The Household v13 gives only the principal a path and keeps unserved buildings in the survey',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:13,generator:3,
  advanced:{shape:'natural',outline:[],compactness:50,scale:110,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:null,strength:100}],places:[],household:{kind:'auto',share:100,labels:true,driveway:false}};
 Object.assign(p.settings,{pattern:'organic',target:24,centers:1,mode:'noble',frontage:100,depth:100,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 for(const change of [q=>q.formatVersion=12,q=>delete q.household,q=>delete q.household.driveway,q=>q.household.driveway=true,q=>q.household.driveway=0]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 for(const kind of ['auto','shed','stable','workshop','cottage']){
  p.household.kind=kind;
  const trial=preview(p),rows=trial.summary.household.properties;
  const {entities,relations}=JSON.parse(trial.archive).project.world;
  assert(rows.length>0);
  assert.equal(entities.filter(e=>e.kind==='accessPath').length,p.settings.target);
  for(const k of ['access-binding','connection'])assert.equal(relations.filter(e=>e.kind===k).length,p.settings.target);
  for(const row of rows){
   const b=entities.find(e=>e.id===row.id);
   assert.equal(row.pathId,null);assert.equal(b.payload.functionalClass,'decorative');assert.deepEqual(b.payload.ports,[]);
   assert.deepEqual(relations.filter(r=>r.sourceId===b.id).map(r=>r.kind),['admin-owner']);
  }
  w.applyGeneration({previewId:trial.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),p);
  const report=w.getPropertySurvey(rows[0].id);
  assert.equal(report.buildings[0].id,rows[0].principalId);assert(report.buildings[0].roadId);
  assert.equal(report.buildings[1].pathId,null);assert.equal(report.buildings[1].roadId,null);
  assert.equal(report.selection.length,3);
  w.reset({replace:true});
  assert.equal(w.getEntities('accessPath').length,p.settings.target);
  assert.equal(w.getEntities('building').filter(e=>!e.payload.ports.length).length,rows.length);
 }
});

test('Inner Court v14 verifies open space, rotations, access, parcel membership and replay',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const {nwEstateIndex}=await import('../src/native/property-survey.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:14,generator:3,seed:77,
  advanced:{shape:'natural',outline:[],compactness:50,scale:120,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:null,strength:100}],places:[],household:{kind:'auto',share:100,labels:true,driveway:false,layout:'auto'},
  masons:{family:'auto',complexity:80,variety:90},builders:{setback:0,alignment:90,variety:75,fill:100}};
 Object.assign(p.settings,{pattern:'hybrid',target:48,centers:1,mode:'mixed',frontage:100,depth:100,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 const norm=o=>JSON.stringify(o).replace(/[a-f0-9]{32}/g,'NS');
 for(const change of [q=>q.formatVersion=13,q=>delete q.household,q=>delete q.household.layout,q=>q.household.layout='constructor',
  q=>q.household.driveway=1,q=>delete q.household.driveway]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 for(const layout of ['auto','ell','yard','enclosed'])for(const driveway of [false,true]){
  const q=structuredClone(p);Object.assign(q.household,{layout,driveway});
  if(layout==='ell'){q.household.kind='shed';delete q.masons;}
  if(layout==='enclosed'){q.settings.mode='noble';q.builders.setback=100;}
  const trial=preview(q),{summary}=trial,{properties,courts}=summary.household;
  assert(courts.length>0,layout);
  const project=JSON.parse(trial.archive).project,idx=nwEstateIndex(project);
  const byId=new Map(idx.houses.map(h=>[h.id,h]));
  assert.equal(idx.houses.length,summary.buildings);
  assert.equal(summary.buildings,q.settings.target+properties.length);
  assert.equal(project.world.entities.filter(e=>e.kind==='accessPath').length,driveway?summary.buildings:q.settings.target);
  for(const b of properties)assert.equal(!!b.pathId,driveway);
  for(const c of courts){
   if(layout!=='auto')assert.equal(c.layout,layout);
   assert.equal(c.memberIds.length,c.layout==='enclosed'?4:2);
   assert(c.width>=4&&c.depth>=5);
   const u=Math.cos(c.rotation),v=Math.sin(c.rotation);
   const boxes=[{l:-c.width/2,r:c.width/2,f:-c.depth/2,b:c.depth/2}];
   for(const id of [c.principalId,...c.memberIds]){
    const h=byId.get(id);assert.deepEqual(idx.locate(h),[c.parcelId]);
    const xs=[],ys=[];
    for(const pt of h.polys[0].outer){
     const x=pt.x-c.x,y=pt.y-c.y;
     xs.push(x*u+y*v);ys.push(y*u-x*v);
    }
    const l=Math.min(...xs),r=Math.max(...xs),f=Math.min(...ys),b=Math.max(...ys);
    for(const [i,box] of boxes.entries()){
     const gap=Math.max(box.l-r,l-box.r,box.f-b,f-box.b);
     assert(gap>=(i?1.5:0)-1e-5,c.layout);
    }
    boxes.push({l,r,f,b});
   }
   const info=summary.builders.find(b=>b.id===c.principalId);
   assert(Math.hypot(info.door.x-c.x+v*c.depth/2,info.door.y-c.y-u*c.depth/2)<1e-5);
  }
  w.applyGeneration({previewId:trial.previewId,replace:true});
  const first=courts[0],survey=w.getPropertySurvey(first.parcelId);
  assert.equal(survey.buildings[0].id,first.principalId);
  assert.deepEqual(new Set(survey.selection),new Set([first.parcelId,first.principalId,...first.memberIds]));
  assert(survey.buildings[0].roadId);
  for(const b of survey.buildings.slice(1))assert.equal(b.roadId,driveway?survey.buildings[0].roadId:null);
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(w.getSnapshot().project),norm(project));
 }
});

test('Guilds v15 match estates to trades, fit auxiliaries and replay pairs and courts',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const {nwEstateIndex}=await import('../src/native/property-survey.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:15,generator:3,seed:77,
  advanced:{shape:'natural',outline:[],compactness:50,scale:120,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:null,strength:100}],places:[],household:{guild:'auto',kind:'auto',share:100,labels:true,driveway:false,layout:'auto'},
  quarters:{identity:100,transition:100,lanes:true},landholders:{street:75,contrast:75,division:70,corners:true},masons:{family:'auto',complexity:80,variety:90},builders:{setback:0,alignment:90,variety:75,fill:100}};
 Object.assign(p.settings,{pattern:'hybrid',target:48,centers:1,mode:'outskirts',frontage:100,depth:100,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 const norm=o=>JSON.stringify(o).replace(/[a-f0-9]{32}/g,'NS');
 for(const change of [q=>q.formatVersion=14,q=>delete q.household.guild,q=>q.household.guild='constructor',
  q=>q.household.guild=['farm'],q=>q.household.layout=null,q=>delete q.household.driveway]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 for(const [guild,wing,store,main] of [
  ['smithy','forge','coal',undefined],['merchant','warehouse','office',undefined],
  ['inn','stable','carriage','Inn'],['farm','barn','granary','Farmhouse'],
  ['manor','quarters','coach','Manor house'],['temple','meeting','vestry','Chapel'],['auto']]){
  const q=structuredClone(p);
  Object.assign(q.household,{guild,driveway:guild==='inn',labels:guild!=='auto'});
  if(guild==='auto')delete q.household.layout;
  const trial=preview(q),{guilds,properties,courts}=trial.summary.household;
  const {project}=JSON.parse(trial.archive),idx=nwEstateIndex(project);
  const entities=new Map(project.world.entities.map(e=>[e.id,e]));
  assert(guilds.length>0);
  if(wing)assert(courts.length>0,guild);
  else assert(new Set(guilds.map(g=>g.trade)).size>1);
  assert.deepEqual(guilds.flatMap(g=>g.memberIds),properties.map(b=>b.id));
  for(const g of guilds){
   const members=properties.filter(b=>b.principalId===g.principalId);
   assert.equal(entities.get(g.principalId).payload.label,main);
   if(wing){
    assert.equal(g.trade,guild);
    assert(members.some(b=>b.kind===wing));
    if(members.length>1)assert(members.some(b=>b.kind===store));
   }else assert.equal(members.length,1);
   for(const b of members){
    assert.deepEqual(idx.locate(idx.houses.find(h=>h.id===b.id)),[g.parcelId]);
    assert.equal(!!b.pathId,q.household.driveway);
    assert.equal(!!entities.get(b.id).payload.label,q.household.labels&&!['stable','coal','office'].includes(b.kind));
   }
  }
  w.applyGeneration({previewId:trial.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(w.getSnapshot().project),norm(project));
 }
});

test('Growing Estate v16 preserves each earlier phase, lot, access and pitched roof',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const {nwEstateIndex}=await import('../src/native/property-survey.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:16,generator:3,seed:77,
  advanced:{shape:'natural',outline:[],compactness:50,scale:120,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:null,strength:100}],places:[],household:{growth:3,guild:'auto',kind:'auto',share:100,labels:true,driveway:false,layout:'auto'},
  quarters:{identity:100,transition:100,lanes:true},landholders:{street:75,contrast:75,division:70,corners:true},masons:{family:'auto',complexity:80,variety:90},builders:{setback:0,alignment:90,variety:75,fill:100}};
 Object.assign(p.settings,{pattern:'hybrid',target:48,centers:1,mode:'outskirts',frontage:100,depth:100,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 const norm=o=>JSON.stringify(o).replace(/[a-f0-9]{32}/g,'NS');
 const {nwPitchedRoof}=await import('../src/native/preview-pitched-roof.js');
 for(const change of [q=>q.formatVersion=15,q=>delete q.household.growth,q=>q.household.growth=4,
  q=>q.household.growth='2',q=>q.household.guild=null,q=>q.household.layout='bad']){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 const seen=new Set();
 for(const court of [false,true]){
  const q=structuredClone(p);
  if(!court){delete q.household.layout;delete q.household.guild;q.household.kind='stable';}
  q.household.driveway=court;
  let previous=[],base;
  for(const stage of [0,1,2,3]){
   if(stage){q.formatVersion=16;q.household.growth=stage;}
   else{q.formatVersion=court?15:13;delete q.household.growth;}
   const trial=preview(q),{growth=[],properties}=trial.summary.household;
   const {project}=JSON.parse(trial.archive),idx=nwEstateIndex(project);
   const houses=new Map(idx.houses.map(h=>[h.id,h]));
   const areas=idx.houses.map(h=>h.area);
   if(!stage)base=areas;
   assert.equal(areas.length,base.length);
   assert.equal(norm(growth.filter(b=>b.phase<stage)),norm(previous));
   previous=growth;
   let delta=0;
   for(const part of growth){
    assert(part.phase<=stage&&part.area>2);
    seen.add(part.phase);delta+=part.area;
    const h=houses.get(part.id);
    assert.deepEqual(idx.locate(h),[part.parcelId]);
    const [roof]=nwPitchedRoof({polygons:h.polys},'hipped');
    assert(!roof.fallback&&roof.seams.length>0);
   }
   assert(Math.abs(areas.reduce((n,a,i)=>n+a-base[i],0)-delta)<1e-5);
   for(const b of properties)assert.equal(!!b.pathId,court);
   for(const b of project.world.entities)assert(!['Stable','Smith’s house','Merchant house','Counting room','Charcoal store'].includes(b.payload.label));
   if(stage===3){
    w.applyGeneration({previewId:trial.previewId,replace:true});
    assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
    w.reset({replace:true});assert.equal(norm(w.getSnapshot().project),norm(project));
   }
  }
 }
 assert.deepEqual(seen,new Set([1,2,3]));
});

test('Architectural Charter v17 assigns district designs, roofs and households and replays exactly',async()=>{
 const {nwCreatePlaygroundSession}=await import('../src/native/preview-api-playground.js');
 const w=nwCreatePlaygroundSession().api.world;
 w.generate({name:'Before',preset:'small',seed:5,replace:true});
 const p={...structuredClone(w.getGenerationContract().presets.hearth),formatVersion:17,generator:3,seed:77,
  advanced:{shape:'natural',outline:[],compactness:50,scale:120,districts:{},forms:{},streets:null},
  hearts:[{kind:'market',position:null,strength:100}],places:[],household:{growth:3,guild:'auto',kind:'auto',share:100,labels:true,driveway:false,layout:'auto'},
  quarters:{identity:100,transition:100,lanes:true},landholders:{street:75,contrast:75,division:70,corners:true},masons:{family:'auto',complexity:80,variety:90},builders:{setback:0,alignment:90,variety:75,fill:100}};
 Object.assign(p.settings,{pattern:'hybrid',target:48,centers:1,mode:'mixed',frontage:100,depth:100,form:'mixed'});
 const preview=q=>w.previewGeneration({text:JSON.stringify(q)});
 const norm=o=>JSON.stringify(o).replace(/[a-f0-9]{32}/g,'NS');
 const districts=['merchant','outskirts','noble','artisan','residential'];
 p.charter=Object.fromEntries(districts.map((key,i)=>[key,{family:'rectangle',weight:100,wealth:i*25,
  complexity:70,share:i===0?0:100,material:['stone','thatch','slate','tile','auto'][i],
  profile:i%2?'hipped':'gabled',trade:'inn'}]));
 for(const change of [q=>q.formatVersion=16,q=>delete q.charter.noble,q=>q.charter.extra={},
  q=>q.charter.noble.trade='constructor',q=>q.charter.noble.weight=101,q=>q.charter.noble.share=-1,
  q=>q.charter.noble.family=['ell'],q=>q.charter.noble.profile='flat',q=>q.charter.noble.material='glass',
  q=>q.charter.noble.complexity=1.5,q=>q.charter.noble.wealth=null,q=>q.charter.noble.extra=0]){
  const q=structuredClone(p);change(q);
  assert.throws(()=>preview(q),e=>e.diagnostic.code==='INVALID_INPUT');
 }
 for(const detached of [true,false]){
  const q=structuredClone(p);
  if(!detached){delete q.household;delete q.masons;}
  const trial=preview(q),{charter,masons,household}=trial.summary;
  const {project,canvas}=JSON.parse(trial.archive);
  const roofs=new Map(canvas.objects.map(r=>[r.targetId,r.settings.roof]));
  assert.equal(charter.length,q.settings.target);
  assert.equal(new Set(charter.map(b=>b.district)).size,5);
  assert.equal(roofs.size,trial.summary.buildings);
  assert.equal(masons.length,charter.length);
  assert(masons.every(b=>b.family==='rectangle'));
  if(detached){
   assert(household.guilds.length>0);
   assert(household.guilds.every(g=>g.trade==='inn'&&g.district!=='merchant'));
  }
  for(const b of charter){
   assert(b.styled);
   if(!detached||b.district==='merchant')assert.equal(b.memberIds.length,0);
   const {profile,material}=q.charter[b.district];
   for(const id of [b.principalId,...b.memberIds]){
    const roof=roofs.get(id);
    assert.equal(roof.profile,profile);assert.equal(roof.material,material);
   }
  }
  w.applyGeneration({previewId:trial.previewId,replace:true});
  assert.deepEqual(JSON.parse(w.getGenerationPreset()),q);
  w.reset({replace:true});assert.equal(norm(w.getSnapshot().project),norm(project));
 }
});

test('The Great Expansion covers every metropolitan roof and preserves a moved outbuilding through history',async()=>{
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const {nwStudioTown,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwValidateCanvas}=await import('../src/native/engine/world-canvas.js');
 const preset={
  format:"mappo-generation-preset",
  formatVersion:18,
  generator:3,
  name:"Crownreach",
  seed:77,
  settings:{"target":1536,"centers":3,"density":72,"openPercent":18,"direction":"balanced","pattern":"hybrid","loops":55,"curvature":80,"frontage":100,"depth":100,"variation":75,"form":"mixed","mode":"mixed"},
  places:[],
  labels:false,
  locks:{},
  stamps:{},
  advanced:{"shape":"natural","outline":[],"compactness":50,"scale":120,"districts":{},"forms":{},"streets":null},
  hearts:[{"kind":"market","position":[25,25],"strength":100},{"kind":"temple","position":[60,55],"strength":100},{"kind":"castle","position":[76,77],"strength":100}],
  frontier:{"taper":85,"clusters":3,"gaps":100},
  forgotten:{"circulation":50,"footpaths":true,"trim":true,"alleys":true},
  highways:{"alignment":75,"exits":["east","west"]},
  landholders:{"street":75,"contrast":75,"division":70,"corners":true},
  quarters:{"identity":100,"transition":100,"lanes":true},
  builders:{"setback":0,"alignment":90,"variety":75,"fill":100},
  masons:{"family":"auto","complexity":100,"variety":100},
  charter:{"merchant":{"family":"corner","weight":60,"complexity":65,"wealth":70,"share":65,"material":"tile","profile":"gabled","trade":"inherit"},"outskirts":{"family":"rectangle","weight":60,"complexity":25,"wealth":20,"share":70,"material":"thatch","profile":"gabled","trade":"inherit"},"noble":{"family":"hall","weight":60,"complexity":90,"wealth":95,"share":90,"material":"slate","profile":"hipped","trade":"inherit"},"artisan":{"family":"annex","weight":60,"complexity":55,"wealth":45,"share":80,"material":"stone","profile":"gabled","trade":"inherit"},"residential":{"family":"ell","weight":60,"complexity":45,"wealth":50,"share":45,"material":"tile","profile":"hipped","trade":"inherit"}},
  household:{"growth":3,"guild":"auto","kind":"auto","share":100,"labels":true,"driveway":false,"layout":"auto"},
  expansion:true
 };
 for(const q of [{...preset,expansion:false},{...preset,formatVersion:17},{...preset,charter:null}])assert.throws(()=>nwCheckStudioPreset(q));
 for(const target of [2048,1536]){
  const {bytes,settlement}=nwStudioTown({...preset,settings:{...preset.settings,target}});
  const h=nwCreateEditorHost();h.open(bytes);
  const {project,canvas}=h.view().document;
  const buildings=project.world.entities.filter(e=>e.kind==='building');
  assert(buildings.length>(target===2048?3900:2800));
  assert.equal(settlement.charter.length,target);
  assert(settlement.charter.every(r=>r.styled));
  assert(settlement.household.courts.some(r=>r.memberIds.length>=5&&r.memberIds.length<=6));
  assert(settlement.household.courts.every(r=>r.memberIds.length<=6));
  assert.equal(nwValidateCanvas(canvas,project).summary.attachedRoofs,buildings.length);
  assert.deepEqual(new Set(canvas.objects.map(o=>o.targetId)),new Set(buildings.map(e=>e.id)));
  assert.throws(()=>nwValidateCanvas({...canvas,objects:[...canvas.objects,canvas.objects[0]]},project));
  if(target===1536){
   const b=buildings.find(e=>!e.payload.ports.length),x=b.geometry.transform.x;
   const pos=()=>h.view().document.project.world.entities.find(e=>e.id===b.id).geometry.transform.x;
   const r=h.previewCoordinated({allowClearance:false,allowReconstruction:false,targetId:b.id,dx:.1,dy:0});
   h.applyMove(r,r.effects.map(e=>e.id));assert.equal(pos(),x+.1);
   h.undo();assert.equal(pos(),x);
   h.redo();assert.equal(pos(),x+.1);
  }
  h.open(h.save());assert.deepEqual(h.view().document.canvas,canvas);
 }
});
