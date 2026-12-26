// The only fixture input is an empty Schema 12 world. Create each road,
// terrain band and junction through review and Apply, including split/merge.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const encode = doc => new TextEncoder().encode(JSON.stringify(doc));
const time = '2026-12-24T00:00:00.000Z';
const sequence = 'b'.repeat(32);
const id = n => 'e:' + sequence + ':' + n;
const at = (x,y=0) => ({x,y});
const road = (start,end,width=4) => ({operation:'road-draw',nodes:[at(start),at(end)],width});
const slope = (index,slopePercent) => ({operation:'terrain-slope',targetId:id(index),slopePercent});
const move = (index,dx) => ({targetId:id(index),dx,dy:0});
const width = (target,width) => ({operation:'road-width',targetId:id(target),width,wholeRoad:true});
function ledge(offset,parentId=null,deltaMm=1000) {
  const radius=100-offset, east=250-offset;
  return {operation:'terrain-create',name:'Step '+offset,parentId,deltaMm,
    polygons:[{outer:[at(offset,-radius),at(east,-radius),at(east,radius),at(offset,radius)],holes:[]}]};
}
const entities = h => h.view().document.project.world.entities;
const roads = h => entities(h).filter(e=>e.kind==='road');
const markers = h => entities(h).filter(e=>e.kind==='junction' && Object.hasOwn(e.payload,'automaticLanding'));
function expectRoute(h,classes,landingXs) {
  assert.deepEqual(roads(h).map(e=>e.payload.class),classes);
  assert.deepEqual(markers(h).map(e=>e.geometry.position.x),landingXs);
  for (const m of markers(h)) {
    assert.deepEqual(m.payload,{automaticLanding:true});
    const incident=roads(h).filter(e=>[e.payload.startId,e.payload.endId].includes(m.id));
    assert.equal(incident.length,2);
  }
  assert.equal(h.view().plan.roads.length,classes.length);
}
function logicalProject(view) {
  // Published allocations are monotone, even after undoing a split.
  const {allocation,...world}=view.document.project.world;
  return {...view.document.project,world};
}

module.exports = function run({nwCreateEditorHost,nwEmptyProject}, fixtureDir, peerApi={nwCreateEditorHost}) {
  const accepted=[], rejected=[], checkpoints=[];
  const fresh=()=>nwCreateEditorHost({now:()=>time});
  function empty() {
    const h=fresh();
    h.open(encode({format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),
      appVersion:'0.4.0-dev',createdAt:time,savedAt:time,
      project:nwEmptyProject('a'.repeat(32),sequence,'Hillside road review')}));
    return h;
  }
  function review(h,q) {
    if (!q.operation) return h.previewMove(q);
    return q.operation.startsWith('terrain-') ? h.previewLand(q) : h.previewRoad(q);
  }
  function accept(h,label,q) {
    const before=h.view(),history=h.history();
    const intent=review(h,q);
    assert.equal(h.view(),before);
    assert.deepEqual(h.history(),history);
    assert(h.isReviewCurrent(intent));
    h.applyMove(intent,intent.effects.map(e=>e.id));
    const after=h.view(),bytes=h.save();
    assert.equal(h.history().undo,history.undo+1);
    assert.equal(h.history().redo,0);
    assert.deepEqual(after.plan.roads,intent.plan.roads);
    h.undo();
    assert.deepEqual(logicalProject(h.view()),logicalProject(before));
    assert.deepEqual(h.view().plan.roads,before.plan.roads);
    assert.equal(h.history().redo,1);
    const allocation=h.view().document.project.world.allocation;
    assert.deepEqual(allocation,after.document.project.world.allocation);
    h.redo();
    assert.deepEqual(h.view().document.project,after.document.project);
    assert.deepEqual(h.view().plan.roads,after.plan.roads);
    assert.deepEqual(h.save(),bytes);
    accepted.push({label,operation:q.operation??'translate',effects:intent.effects,
      savedSha256:digest(bytes),roadsSha256:digest(encode(after.plan.roads))});
    return intent;
  }
  function refuse(h,label,probe,expected='GEOMETRIC_CONFLICT') {
    const before=h.view(),history=h.history(),saved=h.save();
    assert.throws(probe,error=>{
      assert.equal(error.diagnostic?.code,expected,error.message);
      rejected.push({label,diagnostic:error.diagnostic});
      return true;
    });
    assert.equal(h.view(),before);
    assert.deepEqual(h.history(),history);
    assert.deepEqual(h.save(),saved);
  }
  function reopen(h,label) {
    const bytes=h.save(),other=fresh();
    other.open(bytes);
    // The archive orders entity IDs lexically (10 before 2). Keep the exact
    // reopened order in the evidence and compare every record by identity.
    const doc=JSON.parse(new TextDecoder().decode(bytes));
    const byId=rows=>[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    const project=h.view().document.project;
    assert.deepEqual(doc.project,{...project,world:{...project.world,entities:byId(entities(h))}});
    assert.deepEqual(other.view().document.project,doc.project);
    assert.deepEqual(byId(other.view().plan.roads),byId(h.view().plan.roads));
    assert.deepEqual(byId(markers(other)),byId(markers(h)));
    assert.deepEqual(other.save(),bytes);
    assert.equal(other.history().undo,0);
    const peer=peerApi.nwCreateEditorHost({now:()=>time});
    peer.open(bytes);
    assert.deepEqual(peer.save(),bytes);
    assert.deepEqual(peer.view().plan.roads,other.view().plan.roads);
    assert.deepEqual(markers(peer),markers(other));
    checkpoints.push({label,sha256:digest(bytes),formatVersion:doc.formatVersion,
      requiredDomains:doc.requiredDomains,landings:markers(h).map(e=>({id:e.id,...e.geometry.position})),
      roads:h.view().plan.roads,reopenedRoadsSha256:digest(encode(other.view().plan.roads))});
    return other;
  }

  // Raising terrain through an existing road must reconstruct the crossing.
  // The 70/71 boundary separates a continuous slope from a cliff.
  const h=empty();
  accept(h,'flat street',road(-60,115));
  expectRoute(h,['ordinary'],[]);
  accept(h,'raise outer step',ledge(0));
  expectRoute(h,['ramp'],[]);
  accept(h,'raise inner step',ledge(30,id(4)));
  expectRoute(h,['ramp','ramp'],[15]);
  const firstLanding=markers(h)[0].id;
  accept(h,'lower inner cliff to 70%',slope(5,70));
  expectRoute(h,['ramp'],[]);
  accept(h,'lower outer cliff to 70%',slope(4,70));
  expectRoute(h,['ordinary'],[]);
  accept(h,'raise inner step to 71%',slope(5,71));
  expectRoute(h,['ramp'],[]);
  accept(h,'raise outer step to 71%',slope(4,71));
  expectRoute(h,['ramp','ramp'],[15]);
  assert.notEqual(markers(h)[0].id,firstLanding);
  reopen(h,'reconstructed two-step road');

  // Drawing across the same two bands inserts a marked junction. Its marker
  // must survive a round trip and still control how the next move is handled.
  function steps(rise,scenario) {
    const host=empty();
    accept(host,scenario+' outer',ledge(0,null,rise));
    accept(host,scenario+' inner',ledge(30,id(1),rise));
    return host;
  }
  let crossing=steps(1000,'crossing');
  refuse(crossing,'insufficient landing space',()=>crossing.previewRoad(road(-60,115,40)));
  accept(crossing,'draw over two steps',road(-60,115));
  expectRoute(crossing,['ramp','ramp'],[15]);
  assert.deepEqual(crossing.view().plan.roads.map(r=>r.riseMm),[1000,1000]);
  crossing=reopen(crossing,'drawn landing');
  const invalid=JSON.parse(new TextDecoder().decode(crossing.save()));
  const stored=invalid.project.world.entities.find(e=>e.id===id(4));
  assert.deepEqual(stored.payload,{automaticLanding:true});
  stored.payload.automaticLanding=false;
  refuse(crossing,'invalid stored marker',()=>crossing.open(encode(invalid)),'INVALID_INPUT');
  refuse(crossing,'landing too close to rim',()=>crossing.previewMove(move(4,14)));
  refuse(crossing,'road too wide at landing',()=>crossing.previewRoad(width(6,34)));
  accept(crossing,'widen both connected ramps',width(6,5));
  assert.deepEqual(roads(crossing).map(r=>r.payload.width),[5,5]);
  const shorten=accept(crossing,'move back to first ledge',move(5,-90));
  expectRoute(crossing,['ramp'],[]);
  assert(shorten.effects.some(e=>e.id===id(4)&&e.action==='retire'));
  accept(crossing,'extend back over second step',move(5,90));
  expectRoute(crossing,['ramp','ramp'],[15]);
  assert.notEqual(markers(crossing)[0].id,id(4));
  reopen(crossing,'restored crossing after two moves');

  // A user-drawn intermediate junction at the very same coordinate is an
  // intentional control point. A matching endpoint move must leave it alone.
  const manual=steps(1000,'manual');
  accept(manual,'draw explicit intermediate point',{...road(-60,115),nodes:[at(-60),at(15),at(115)]});
  expectRoute(manual,['ramp','ramp'],[]);
  accept(manual,'shorten explicit road',move(5,-90));
  expectRoute(manual,['ramp','ordinary'],[]);
  assert.deepEqual(entities(manual).find(e=>e.id===id(4)).geometry.position,{x:15,y:0,z:0});
  reopen(manual,'explicit junction retained');

  // Reshaping a flat road over the hill and back requires three cuts in
  // reverse station order. Keep both bends and the original travel direction.
  const returnTrip=steps(1000,'return route');
  accept(returnTrip,'draw alongside hill',{operation:'road-draw',nodes:[at(-50,-55),at(-50,55)],width:4});
  expectRoute(returnTrip,['ordinary'],[]);
  const reshape=interior=>({operation:'road-reshape',targetId:id(5),interior});
  refuse(returnTrip,'bend on inner rim',()=>returnTrip.previewRoad(reshape([at(30)])));
  accept(returnTrip,'reshape uphill and downhill',reshape([at(80,-32),at(80,32)]));
  expectRoute(returnTrip,['ramp','ramp','ramp','ramp'],[15,80,15]);
  assert.deepEqual(markers(returnTrip).map(m=>m.geometry.position.y),[43.5,0,-43.5]);
  const byStart=new Map(roads(returnTrip).map(r=>[r.payload.startId,r]));
  const ordered=[];
  let endpoint=id(3);
  for (const rise of [1000,1000,-1000,-1000]) {
    const r=byStart.get(endpoint);
    const rendered=returnTrip.view().plan.roads.find(row=>row.id===r.id);
    assert.equal(rendered.riseMm,rise);
    ordered.push(...r.geometry.interior);
    endpoint=r.payload.endId;
  }
  assert.equal(endpoint,id(4));
  assert.deepEqual(ordered,[{x:80,y:-32,z:0},{x:80,y:32,z:0}]);
  reopen(returnTrip,'three automatic cuts');

  // A direct 25 m climb cannot cover 8 m of rise at 25% grade. Both ramps
  // need actual switchbacks, with the intervening landing still on the shelf.
  const steep=steps(8000,'switchback');
  accept(steep,'fit two short climbs',road(-10,40));
  expectRoute(steep,['ramp','ramp'],[15]);
  for (const r of steep.view().plan.roads) {
    assert.equal(r.riseMm,8000);
    assert(r.points.length>=4 && r.points.some(p=>p.y!==0));
    assert(r.grade>0 && r.grade<=25);
  }
  reopen(steep,'switchback geometry');
  return {accepted,rejected,checkpoints,undoRedoPairs:accepted.length};
};
module.exports.names=['nwCreateEditorHost','nwEmptyProject'];
