// Small, deterministic Schema 12 worlds. The building straddles the east edge
// of a terrace. Changing the slope there from 70 to 71 creates a cliff.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const stamp = '2026-12-24T18:00:00.000Z';
const namespace = 'a'.repeat(32);
const id = n => 'e:' + namespace + ':' + n;
const box = (x,y) => [{outer:[{x:-x,y:-y},{x,y:-y},{x,y},{x:-x,y}],holes:[]}];
const bytes = data => new TextEncoder().encode(JSON.stringify(data));
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const request = slopePercent => ({operation:'terrain-slope', targetId:id(1), slopePercent});
const saved = data => {
  const {savedAt, ...rest} = JSON.parse(new TextDecoder().decode(data));
  assert.equal(typeof savedAt,'string');
  return rest;
};
function fixture(slope, variant='clear') {
  const payload = {name:'Shelf',parentId:null,deltaMm:5000};
  if (slope !== undefined) payload.slopePercent = slope;
  const entities = [{id:id(1),kind:'terrainBand',origin:'authored',
    geometry:{kind:'area',z:0,polygons:box(50,40)},payload}];
  if (variant === 'occupied') entities.push({
    id:id(2),kind:'building',origin:'authored',
    geometry:{kind:'localArea',polygons:box(2,3),transform:{x:50,y:0,z:0,rotation:0}},
    payload:{functionalClass:'decorative',height:3,ports:[]}
  });
  if (variant === 'nested') entities.push({
    id:id(2),kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons:box(25,20)},
    payload:{name:'Above',parentId:id(1),slopePercent:26,deltaMm:3000}
  });
  const world = {id:'w:'+'b'.repeat(32),name:'Shelf',units:'m',coordinateSystem:'cartesian-xyz',
    allocation:{version:1,namespaces:[{namespace,highWater:entities.length}]},entities,
    relations:[],policies:{locks:[],profile:'adaptive-clearance',rules:[]}};
  return bytes({appVersion:'0.4.0-dev',createdAt:stamp,savedAt:stamp,documentId:'d:'+'d'.repeat(32),
    format:'mappo-project',formatVersion:9,project:{schemaVersion:12,world},requiredDomains:['mappo.terrain/1']});
}

function run(api, fixtureDir, peerApi=api) {
  const host = api.nwCreateEditorHost();
  const commits = [], refusals = [];
  const counts = () => [host.history().undo, host.history().redo];
  const capture = () => {
    const {revision,plan} = host.view();
    return {revision,plan,history:counts(),document:saved(host.save())};
  };
  function reject(label, code, attempt) {
    const before = capture();
    let diagnostic;
    assert.throws(attempt, error => {
      diagnostic = error.diagnostic;
      return diagnostic?.code === code;
    }, label);
    assert.deepEqual(capture(),before, label + ' changed accepted state');
    refusals.push({label,diagnostic});
    return diagnostic;
  }
  function commit(q, expectedSlopes) {
    const prior = capture();
    const review = host.previewLand(q);
    assert.deepEqual(capture(),prior,'Preview changed accepted state');
    assert.equal(host.isReviewCurrent(review),true);
    const ids = review.effects.map(e=>e.id);
    host.applyMove(review,ids);
    assert.equal(host.isReviewCurrent(review),false);
    const after = capture();
    assert.equal(after.revision,prior.revision+1);
    assert.deepEqual(after.history,[prior.history[0]+1,0]);
    assert.deepEqual(after.plan,review.plan);
    const bands = after.document.project.world.entities.filter(e=>e.kind==='terrainBand');
    assert.equal(bands.length,expectedSlopes.length);
    const surfaces = bands.map(({id:key,payload},i) => {
      const slope = expectedSlopes[i];
      // Commands accept 100, persistence represents it by omitting the field.
      assert.equal(Object.hasOwn(payload,'slopePercent'),slope!==100);
      assert.equal(payload.slopePercent ?? 100,slope);
      const row = after.plan.areas.find(a=>a.id===key);
      assert.equal(row.slopePercent,slope);
      assert.equal(api.continuousRoadBand(bands[i]),slope<=70);
      return {id:key,parentId:payload.parentId,slope,heightMm:row.heightMm};
    });
    const encoded = host.save();
    const reopened = peerApi.nwCreateEditorHost();
    reopened.open(encoded);
    assert.deepEqual(saved(reopened.save()),after.document);
    assert.deepEqual(reopened.view().plan,after.plan);
    assert.equal(reopened.history().undo,0);
    host.undo();
    const undo = capture();
    assert.deepEqual(undo.history,[prior.history[0],1]);
    assert.deepEqual(undo.plan,prior.plan);
    // Undo must not make previously allocated copy IDs available for reuse.
    const expectedUndo = structuredClone(prior.document);
    if (q.operation==='terrain-copy') {
      assert.equal(after.document.project.world.allocation.namespaces[0].highWater,4);
      expectedUndo.project.world.allocation = after.document.project.world.allocation;
    }
    assert.deepEqual(undo.document,expectedUndo);
    host.redo();
    const redo = capture();
    assert.deepEqual(redo.history,after.history);
    assert.deepEqual(redo.plan,after.plan);
    assert.deepEqual(redo.document,after.document);
    commits.push({request:q,effects:review.effects,surfaces,archive:hash(after.document),
      plan:hash(after.plan),undo:hash(undo.document),redo:hash(redo.document)});
    return after;
  }

  host.open(fixture(undefined));
  const clear = capture();
  assert.equal(clear.plan.areas[0].slopePercent,100);
  for (const value of [0,70,71,99,100]) commit(request(value),[value]);
  assert.deepEqual(capture().document,clear.document);
  reject('unchanged cliff','INVALID_INPUT',()=>host.previewLand(request(100)));
  for (const value of [-1,101,44.5,'44',null]) {
    reject('edit '+JSON.stringify(value),'INVALID_INPUT',()=>host.previewLand(request(value)));
  }
  for (const value of [-1,100,101,44.5,'44',null]) {
    reject('archive '+JSON.stringify(value),'INVALID_INPUT',()=>host.open(fixture(value)));
  }
  const pending = host.previewLand(request(60));
  reject('missing approval','CONSENT_REQUIRED',()=>host.applyMove(pending,[]));
  reject('consumed review','STALE_REVIEW',()=>host.applyMove(pending,[id(1)]));
  const stale = host.previewLand(request(60));
  host.previewLand(request(42));
  reject('replaced review','STALE_REVIEW',()=>host.applyMove(stale,[id(1)]));

  host.open(fixture(44,'occupied'));
  commit(request(70),[70]);
  const diag = reject('cliff through a building','GEOMETRIC_CONFLICT',()=>host.previewLand(request(71)));
  assert.deepEqual(diag.affectedRecordIds,[id(1),id(2)]);
  commit(request(0),[0]);

  host.open(fixture(31,'nested'));
  commit(request(70),[70,26]);
  const changed = commit({operation:'terrain-height',targetId:id(1),deltaMm:4000},[70,26]);
  assert.deepEqual(changed.plan.areas.map(a=>a.heightMm),[4000,7000]);
  const copied = commit({operation:'terrain-copy',targetId:id(1),parentId:null,dx:150,dy:0},[70,26,70,26]);
  const copies = copied.document.project.world.entities;
  assert.equal(copies[3].payload.parentId,copies[2].id);
  const moved = commit({operation:'terrain-transform',targetId:id(1),pivotX:0,pivotY:0,dx:4,dy:5,
    angleDegrees:0,scaleX:1,scaleY:1},[70,26,70,26]);
  const entities = moved.document.project.world.entities;
  assert.deepEqual(entities.slice(2),copies.slice(2));
  for (let i=0;i<2;i++) {
    const first = row=>row.geometry.polygons[0].outer[0];
    assert.deepEqual(first(entities[i]),{x:first(copies[i]).x+4,y:first(copies[i]).y+5});
  }

  // Exercise the independent replay verifier itself. Mutate only disposable
  // proposals. These changes cannot be requested through the frozen review.
  const base = host.view().document.project;
  const meter = () => api.nwCreateStructureMeter();
  const intent = api.nwTerrainRequest(request(50),meter());
  const reserve = api.nwTerrainReservation(base,intent,meter());
  const {project,effects} = api.nwTerrainProposal(base,intent,reserve,meter());
  const verify = (next,reported) => api.nwVerifyLandDelta(base,next,intent,reserve,reported,meter());
  assert.deepEqual(verify(project,effects),effects);
  const defect = 'INTERNAL_VERIFICATION_DEFECT';
  reject('omitted effect',defect,()=>verify(project,[]));
  const wrong = structuredClone(project);
  wrong.world.entities[0].payload.slopePercent = 51;
  reject('substituted slope',defect,()=>verify(wrong,effects));
  const extra = structuredClone(project);
  extra.world.entities[3].payload.deltaMm++;
  reject('unreported secondary edit',defect,()=>verify(extra,effects));

  return {commits,refusals,independentReplay:true};
}

module.exports = run;
module.exports.names = ['nwCreateEditorHost','nwCreateStructureMeter','nwTerrainRequest',
  'nwTerrainReservation','nwTerrainProposal','nwVerifyLandDelta','continuousRoadBand'];
