// An authored six-record crossing. Both editors receive the same known dry
// bearing positions, independent of either editor's automatic fitter.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const point = x => ({x,y:0,z:0});
const area = (left,right,radius=30) => [{
  outer:[{x:left,y:-radius},{x:right,y:-radius},{x:right,y:radius},{x:left,y:radius}],holes:[]
}];
const near = (actual,expected) => assert(Math.abs(actual-expected) < 1e-8,
  'Expected ' + expected + ', got ' + actual);

function crossing(api,left,reverse) {
  const project = api.nwEmptyProject('a'.repeat(32),'b'.repeat(32),'High bank crossing');
  const world = project.world;
  function add(kind,geometry,payload) {
    const id = 'e:'+'b'.repeat(32)+':'+(++world.allocation.namespaces[0].highWater);
    world.entities.push({id,kind,origin:'authored',geometry,payload});
    return id;
  }
  const water = add('waterBody',{kind:'area',z:0,polygons:area(left,left+30)},
    {waterKind:'river',name:'Narrow stream'});
  const startId = add('junction',{kind:'point',position:point(0)},{});
  const endId = add('junction',{kind:'point',position:point(120)},{});
  const road = add('road',{kind:'path',interior:[]},
    {startId,endId,width:4,class:'ramp',rights:'public'});
  // A four metre deck needs a two metre sweep plus a 24 cm dry bearing.
  const abutments = [left-2.24,left+32.24];
  if (reverse) abutments.reverse();
  const [fromDistance,toDistance] = abutments;
  const span = add('bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:road,fromDistance,toDistance}]},
    {name:'Iron crossing',deckWidth:4,appearance:'iron'});
  const terrain = add('terrainBand',{kind:'area',z:0,polygons:area(95,160,35)},
    {name:'Upland',parentId:null,deltaMm:20000});
  const stamp = '2026-12-24T10:00:00.000Z';
  const document = {format:'mappo-project',formatVersion:10,documentId:'d:'+'c'.repeat(32),
    requiredDomains:['mappo.waters/1','mappo.bridges/1','mappo.bridge-appearance/1','mappo.terrain/1','mappo.ramps/1'],
    appVersion:'0.4.0-dev',createdAt:stamp,savedAt:stamp,project};
  const host = api.nwCreateEditorHost();
  host.open(new TextEncoder().encode(JSON.stringify(document)));
  assert.deepEqual(host.view().document.project,project);
  return {host,water,span,road,terrain};
}

function deck(plan) {
  const bridges = plan.paths.filter(path=>path.kind==='bridgeSpan');
  assert.equal(bridges.length,1);
  return bridges[0];
}

function run(api, fixtureDir, peerApi=api) {
  const accepted = [], refused = [];
  for (const reverse of [false,true]) {
    function attempt(test,left,request,expected,reason) {
      const ids = crossing(api,left,reverse);
      const {host,span,road,terrain} = ids;
      const before = host.view(), history = structuredClone(host.history()), q = request(ids);
      const heightEdit = q.operation==='terrain-height';
      const preview = heightEdit ? api.bridgeHeightPreview(before,q) : null;
      if (reason) {
        if (heightEdit) assert.equal(preview,null);
        assert.throws(()=>host.previewLand(q), error=>{
          const d = error.diagnostic;
          assert.equal(d?.code,'GEOMETRIC_CONFLICT');
          assert.match(d.message,reason);
          refused.push({test,reverse,code:d.code,reason:d.message,affected:d.affectedRecordIds});
          return true;
        });
        assert.equal(host.view(),before);
        assert.deepEqual(host.history(),history);
        return;
      }
      const trial = host.previewLand(q);
      assert.equal(host.view(),before);
      assert.deepEqual(host.history(),history);
      assert.equal(trial.effects.filter(e=>e.id===span).length,1);
      host.cancelMove();
      assert.equal(host.view(),before);
      const review = host.previewLand(q);
      assert.deepEqual(review.effects,trial.effects);
      host.applyMove(review,review.effects.map(effect=>effect.id));
      const after = host.view(), project = after.document.project;
      const records = new Map(project.world.entities.map(e=>[e.id,e]));
      const path = deck(after.plan);
      assert.equal(path.id,span);
      assert.equal(path.appearance,'iron');
      assert.equal(path.width,expected.width ?? 4);
      assert.equal(records.get(span).payload.name,'Iron crossing');
      const [interval] = records.get(span).geometry.intervals;
      assert.equal(interval.carrierId,road);
      assert.equal(interval.fromDistance>interval.toDistance,reverse);
      const ends = expected.ends ?? [left-2.24,left+32.24];
      const xs = reverse ? [...ends].reverse() : ends;
      assert.equal(path.points.length,2);
      path.points.forEach((p,i)=>{near(p.x,xs[i]); near(p.y,0);});
      assert.equal(path.levels.reverse,reverse);
      assert.equal(path.levels.roadId,road);
      assert(path.levels.grade > 0 && path.levels.grade <= 25+1e-8);
      near(path.levels.run,ends[1]-ends[0]);
      const bends = records.get(road).geometry.interior;
      if (heightEdit) {
        assert(preview,'Safe terrain height needs a live bridge preview');
        assert.deepEqual(deck(preview),path);
        assert.equal(records.get(terrain).payload.deltaMm,q.deltaMm);
        near(path.levels.end,q.deltaMm/1000);
        assert.equal(records.get(road).payload.class,'ramp');
      }
      if (expected.bend) {
        assert.equal(bends.length,2);
        assert(bends.some(p=>Math.abs(p.y)>1));
        assert(bends.every(p=>expected.bend==='before' ? p.x<ends[0] : p.x>ends[1]));
        // A bend before the span changes both saved distances but neither
        // world-space bearing. A bend after it must leave distances alone.
        const extra = expected.bend==='before' ? 4.02 : 0;
        near(interval.fromDistance,xs[0]+extra);
        near(interval.toDistance,xs[1]+extra);
        near(path.levels.runA+path.levels.runB+path.levels.run,124.02);
      } else {
        assert.equal(bends.length,0);
        near(interval.fromDistance,xs[0]);
        near(interval.toDistance,xs[1]);
      }
      assert.equal(host.history().undo,1);
      host.undo();
      assert.deepEqual(host.view().document.project,before.document.project);
      assert.deepEqual(deck(host.view().plan),deck(before.plan));
      host.redo();
      assert.deepEqual(host.view().document.project,project);
      assert.deepEqual(deck(host.view().plan),path);
      const bytes = host.save();
      for (const reader of new Set([api,peerApi])) {
        const reopened = reader.nwCreateEditorHost();
        reopened.open(bytes);
        assert.deepEqual(reopened.view().document.project,project);
        assert.deepEqual(deck(reopened.view().plan),path);
      }
      const {savedAt,...saved} = JSON.parse(new TextDecoder().decode(bytes));
      accepted.push({test,reverse,effects:review.effects,interval,bends,path,save:digest(saved)});
    }
    const height = deltaMm=>ids=>({operation:'terrain-height',targetId:ids.terrain,deltaMm});
    const width = deckWidth=>ids=>({operation:'bridge-customize',targetId:ids.span,deckWidth});
    const river = (a,b)=>ids=>({operation:'automatic-crossing',edit:{
      operation:'container-reshape',targetId:ids.water,polygons:area(a,b)
    }});
    attempt('at grade limit',42,height(30000),{});
    attempt('longer dry approach after deck',42,height(31000),{bend:'after'});
    attempt('longer dry approach before deck',52,height(31000),{bend:'before'});
    attempt('impossible rise',42,height(45000),null,/grade .* exceeds 25%/);
    attempt('wider dry deck',42,width(4.4),{width:4.4});
    attempt('undersized deck',42,width(2),null,/deck narrower than carrier/);
    attempt('wet bearing',42,width(4.5),null,/wet bridge abutment/);
    attempt('one bank retreats',42,river(42,66),{ends:[39.76,68.24]});
    attempt('one bank expands',42,river(42,85),{ends:[39.76,87.24]});
    attempt('both banks move',42,river(41,63),{ends:[38.76,65.24]});
    attempt('bank touches cliff',42,river(30,95),null,/River must cross each cliff once/);
  }
  assert.equal(accepted.length,14);
  assert.equal(refused.length,8);
  return {accepted,refused};
}

module.exports = run;
module.exports.names = ['nwEmptyProject','nwCreateEditorHost','bridgeHeightPreview'];
