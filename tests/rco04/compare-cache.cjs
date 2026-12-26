// Placement behavior and cache checks on small, independent geometries.
const assert = require('node:assert/strict');
const {sha} = require('../rco01/common.cjs');
const digest = data => sha(JSON.stringify(data));
const names = ['yardModel', 'freeYard', 'residentialKinds', 'blooms', 'lifeSizes',
  'validateDecorations', 'styledDecoration'];
const roles = ['Cottage','Farmhouse','Manor','Cottage','Tannery','Merchant','Fishery','Inn','Cottage','Workshop'];

function lot(seed, role, angle) {
  const u = Math.cos(angle), v = Math.sin(angle);
  const point = (x, y) => ({x:x*u-y*v, y:x*v+y*u});
  const area = (kind, number, l, b, r, t) => ({id:'entity:test:'+number, kind, polygons:[
    {outer:[point(l,b),point(r,b),point(r,t),point(l,t)], holes:[]}
  ]});
  const parcel = area('parcel', seed, -11,-10,11,10);
  const house = area('building', seed+1000, -4,-4,4,3);
  const path = {points:[point(0,-4),point(0,-13)], width:1.5, id:'access'};
  const areas = [parcel, house];
  if (role === 'Fishery') areas.push(area('waterBody', 3000, -10,11,10,15));
  const plan = {areas, roads:[], paths:[path], bounds:{minX:-20,minY:-20,maxX:20,maxY:20}};
  const project = {world:{
    entities:areas.map(({id,kind}) => ({id,kind,origin:'generated',payload:kind==='building'?{label:role}:{}})),
    relations:[{kind:'access-binding',sourceId:house.id,targetId:path.id}]
  }};
  return {plan, project, existing:[], appearance:{decorationDensity:100}, area};
}

function model(api, {plan, project, existing, appearance}) {
  return api.yardModel(plan, project, null, existing, appearance);
}

// Check the full rotated span using the independent parcel-local axes. A
// circumscribed disc per slice checks corners, the entrance and containment.
function residential(history, direct, restored) {
  const cases = [], count = Object.fromEntries(history.residentialKinds.map(k => [k,0]));
  assert.deepEqual(history.residentialKinds, direct.residentialKinds);
  assert.equal(Object.keys(count).length, 24);
  let samples = 0;
  for (let seed=1; seed<=180; seed++) {
    const angle = seed*Math.PI/17;
    const inputs = lot(seed, roles[seed%roles.length], angle);
    const key = inputs.plan.areas[0].id;
    const rows = api => model(api,inputs).lots.get(key).rows;
    const generated = rows(direct);
    assert.deepEqual(generated, rows(history), 'RDA-12J parcel '+seed);
    assert.deepEqual(generated, rows(restored), 'RRS-05 parcel '+seed);
    direct.validateDecorations(structuredClone(generated));
    cases.push([key,generated]);
    for (const r of generated) {
      if (!Object.hasOwn(count, r.kind)) continue;
      count[r.kind]++;
      const padding = [.58,.78,.95][r.variant]*1.33;
      const [width,height] = history.blooms.includes(r.kind) ? [r.size+padding,padding]
        : history.lifeSizes[r.kind].map(n => n*r.scale);
      const countDiscs = Math.ceil(width/.65);
      const radius = Math.hypot(width/countDiscs,height)/2;
      const theta = r.turn * Math.PI/180 - angle;
      const cx = r.x*Math.cos(angle) + r.y*Math.sin(angle);
      const cy = r.y*Math.cos(angle) - r.x*Math.sin(angle);
      for (let j=0; j<countDiscs; j++) {
        const offset = width*((j+.5)/countDiscs-.5);
        const x = cx + offset*Math.cos(theta), y = cy + offset*Math.sin(theta);
        assert(Math.abs(x)+radius<11 && Math.abs(y)+radius<10, r.kind+' crosses the parcel boundary');
        assert(Math.hypot(Math.max(0,Math.abs(x)-4),Math.max(0,-4-y,y-3))>radius, r.kind+' touches the house');
        assert(Math.hypot(x,Math.max(0,-13-y,y+4))>radius+.75, r.kind+' blocks the approach');
        samples++;
      }
    }
  }
  for (const [id,n] of Object.entries(count)) assert(n>0, 'Unplaced '+id);
  return {lots:cases.length, counts:count, samples, sha256:digest(cases)};
}

function scenario(api) {
  const {area, ...fixture} = lot(11, 'Cottage', 0);
  const {plan,project,appearance} = fixture;
  const saved = area('parcel',12,14,-8,22,8);
  plan.areas.push(saved, area('settlement',17,-40,-40,40,40));
  plan.roads.push({id:'road:21', points:[{x:-35,y:26},{x:35,y:26}],width:3});
  plan.bounds = {minX:-40,minY:-40,maxX:40,maxY:40};
  project.world.entities.push({kind:'parcel',origin:'generated',id:saved.id,payload:{}});
  appearance.objects = [{targetId:saved.id,settings:{yard:[api.styledDecoration('bench',1,0,40,0)]}}];
  appearance.decorations = [api.styledDecoration('lantern',-26,3,54,1)];
  return fixture;
}

// Compare object identity as well as value. A cold recomputation can return
// identical positions. A cache that reuses saved rows would drop a live edit.
function cache(api, expectGeneratedOrdinals=false) {
  const seed = scenario(api);
  const owned = seed.plan.areas[0].id, manual = seed.appearance.objects[0].targetId;
  const rows = (data, id) => data.lots.get(id).rows;
  const free = data => rows(data, api.freeYard);
  const key = input => api.yardSurveyKey(input.plan,input.project,input.existing,input.appearance);
  const summary = [];
  const probes = [
    ['new snapshot', x => x, true],
    ['map paint', x => {x.appearance.groundCoverage=60; x.appearance.groundDetail=55;}, true],
    ['saved paint', x => {
      x.appearance.decorations[0].groundDetail=0;
      x.appearance.objects[0].settings.yard[0].groundDetail=92;
    }, true],
    ['saved parcel rotation', x => {x.appearance.objects[0].settings.yard[0].turn=121;}],
    ['saved independent move', x => {x.appearance.decorations[0].x=-32;}],
    ['empty saved yard', x => {x.appearance.objects[0].settings.yard=[];}],
    ['independent erasure', x => {delete x.appearance.decorations; x.appearance.landscapeEdited=true;}],
    ['density zero', x => {x.appearance.decorationDensity=0;}],
    ['parcel geometry', x => {x.plan.areas[0].polygons[0].outer[1].x=9;}],
    ['access width', x => {x.plan.paths[0].width=4;}],
    ['street width', x => {x.plan.roads[0].width=8;}],
    ['limits', x => {x.plan.bounds.maxY=29;}],
    ['building role', x => {x.project.world.entities[1].payload.label='Merchant';}],
    ['scatter obstruction', x => {x.existing.push({x:0,y:0,radius:15});}]
  ];
  for (const [name, change, reuse=false] of probes) {
    const first = structuredClone(seed), next = structuredClone(seed);
    const cold = model(api,first);
    assert.strictEqual(model(api,first),cold,'per-plan frame cache');
    assert(rows(cold,owned).length && free(cold).length>1,'fixture needs both generated domains');
    const original = digest(cold.items);
    change(next);
    const after = model(api,next);
    assert.equal(digest(key(first))===digest(key(next)),reuse,name+' key');
    assert.equal(rows(cold,owned)===rows(after,owned),reuse,name+' parcel reuse');
    assert.equal(free(cold)[1]===free(after)[1],reuse,name+' independent reuse');
    assert.strictEqual(rows(after,manual), next.appearance.objects[0].settings.yard, name);
    assert.notStrictEqual(rows(cold,manual), rows(after,manual), name);
    if (next.appearance.decorations) {
      assert.strictEqual(free(after)[0], next.appearance.decorations[0], name);
      assert.notStrictEqual(free(after)[0],free(cold)[0],name);
    } else assert.equal(free(after).length,0);
    if (name==='density zero') {
      assert.deepEqual(rows(after,owned),[]);
      assert.equal(free(after).length,1);
    }
    assert.equal(digest(cold.items), original, name+' modified the previous snapshot');
    const restored = model(api,structuredClone(seed));
    assert.deepEqual(restored.items, cold.items, name+' restored positions');
    assert.equal(rows(restored,owned)===rows(cold,owned), reuse, name+' single-survey eviction');
    // RDG-10 shades generated scenery by its ordinal after the saved prefix.
    // Derive the exact added field on the reference only. Compare the entire
    // candidate frame unchanged, including the absence of fields elsewhere.
    const prefix=next.appearance.decorations?.length??0;
    const expected=expectGeneratedOrdinals&&prefix?after.items.map(item=>
      item.parcelId===api.freeYard&&item.index>=prefix
        ? {...item,surveyIndex:item.index-prefix} : item):after.items;
    summary.push({name,reuse,generated:rows(after,owned).length,
      free:free(after).length,items:digest(expected),key:digest(key(next))});
  }
  return summary;
}

module.exports = {names, residential, cache};
