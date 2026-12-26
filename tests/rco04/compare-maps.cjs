// A full RRS-05 view supplies untouched later scenes to the 12J placement test.
// Do not truncate a save to persuade an older reader to accept a new field.
const assert = require('node:assert/strict');
const {isDeepStrictEqual: equal} = require('node:util');
const {join} = require('node:path');
const {base, opened, sha} = require('../rco01/common.cjs');

const names = ['nwCreateEditorHost','nwPngScene','nwScatterPresentation','yardModel',
  'freeYard','yardUpdate','placementTags','validateDecorations'];
const digest = value => sha(JSON.stringify(value));
const fixtureDir = join(base,'tests/rrs/fixtures');
const stable = new Set((
  'bale bollard bunting cask compost cow cropbed ditch eagle farmwagon feeder fountain glasshouse '+
  'haystack hive inlay merchant notice orchardrow plankwalk plough rail scarecrow sheep stall townwell urn vineyard'
).split(' '));

// These kinds participate in later passes or use space those passes reserve.
// Several are shared across passes. We still compare every one against 12J.
const subsequent = {
  'Wilderness variation and remnants (RDA-13)': 'antlers bedbundle firepit grit logseat lostpack ribs rubble ruins',
  'Woodland and stand spacing (RDA-15, RDA-15A, RDA-20)': 'denhole fern leaflitter mushrooms oak stump windfall',
  'Water margin and companions (RDA-16, RRS-05)': 'cattails dunegrass fishnet flotsam outcrop pads riverstone rushes scree shells shorestones',
  'Roadside furniture and verges (RDA-17)': 'bench crate forksign grainbag grate hitch lantern pebbles signpost trough tuft wildflowers',
  'Highlands (RDA-18)': 'bedrock rockfall shrub'
};
const laterKinds = Object.values(subsequent).join(' ').split(' ').sort();

function open(api,bytes) {
  const host = api.nwCreateEditorHost();
  host.open(new Uint8Array(bytes));
  return host;
}
function fromReader(api,input) {
  const host = open(api,input.bytes);
  const view = host.view();
  return {view,scene:api.nwPngScene(view)};
}

function rows(api,scene) {
  const {plan, project, scatter, palette, appearance} = scene;
  const instances = api.nwScatterPresentation(scatter,project,palette).instances;
  const frame = api.yardModel(plan,project,scatter,instances,appearance);
  const lots = [...frame.lots].filter(([key]) => key !== api.freeYard);
  const free = frame.lots.get(api.freeYard).rows;
  const saved = appearance?.decorations ?? [];
  assert.deepEqual(free.slice(0,saved.length),saved);
  if (appearance?.landscapeEdited) assert.deepEqual(free,saved);
  const targets = plan.areas.filter(o => o.kind==='parcel' && o.polygons[0]?.outer.length);
  assert.deepEqual(lots.map(([id])=>id),targets.map(o=>o.id));
  const overrides = new Map((appearance?.objects ?? []).filter(o=>o.settings.yard)
    .map(o=>[o.targetId,o.settings.yard]));
  for (const [key,lot] of lots) {
    assert.equal(!!lot.saved,overrides.has(key),key);
    if (lot.saved) assert.deepEqual(lot.rows,overrides.get(key));
  }
  const ids = new Set();
  for (const item of frame.items) {
    assert(Object.hasOwn(api.placementTags,item.r.kind),item.r.kind);
    const source = frame.lots.get(item.parcelId);
    assert.strictEqual(source.rows[item.index],item.r);
    const id = item.parcelId+'/'+item.index;
    assert(!ids.has(id),'duplicate item index '+id);
    ids.add(id);
  }
  assert.equal(ids.size,lots.reduce((n,[,lot])=>n+lot.rows.length,free.length));
  return {lots, free, items:frame.items, scatter:instances};
}

function sameRows(expected,actual,name) {
  for (const field of ['lots','free','items','scatter']) {
    const a=expected[field], b=actual[field];
    if (!equal(a,b)) {
      const at = a.findIndex((v,i)=>!equal(v,b[i]));
      assert.fail(name+' '+field+' mismatch at '+(at<0?a.length:at)+', lengths '+a.length+'/'+b.length);
    }
  }
}

function comparison(a,b) {
  // Report the exact scope of future work without silently ignoring any row.
  const kinds = [...new Set([...a,...b].map(r=>r.kind))].sort();
  const changed = {};
  const take = rows => rows.filter(r=>stable.has(r.kind));
  const shared = take(a);
  assert.deepEqual(shared,take(b),'shared ordered farm and public-space rows');
  for (const kind of kinds) {
    const left=a.filter(r=>r.kind===kind), right=b.filter(r=>r.kind===kind);
    if (equal(left,right)) continue;
    assert(laterKinds.includes(kind),'unexpected new free row discrepancy '+kind);
    changed[kind] = [left.length,right.length];
  }
  return {exact:equal(a,b), count:b.length, sha256:digest(b), sharedCount:shared.length,
    sharedDigest:digest(shared), changed, sharedKinds:[...new Set(shared.map(r=>r.kind))].sort()};
}

function runMap(history,direct,restored,row) {
  const data=opened(join(fixtureDir,row.file));
  assert.equal(data.sha256,row.sha256);
  const current=fromReader(restored,data);
  const canvas=current.view.document.canvas;
  const later=['groundDetail','groundCoverage'].filter(k=>Object.hasOwn(canvas,k));
  let old, test;
  if (later.length) {
    for(const api of [history,direct]) assert.throws(()=>open(api,data.bytes),/Canvas appearance: unknown\/accessor field/);
    // Both get an intact scene, including the actual stored appearance.
    old=current.scene;
    test=structuredClone(old);
  } else {
    const original=fromReader(history,data), candidate=fromReader(direct,data);
    for(const key of ['project','canvas']) {
      assert.deepEqual(original.view.document[key],candidate.view.document[key]);
      assert.deepEqual(current.view.document[key],candidate.view.document[key]);
    }
    assert.deepEqual(original.view.plan,candidate.view.plan);
    old=original.scene;
    test=candidate.scene;
  }
  const expected=rows(history,old), actual=rows(direct,test);
  sameRows(expected,actual,row.file);
  const reference=rows(restored,current.scene);
  // Include every lot, including empty, explicitly cleared and saved lots.
  assert.deepEqual(actual.lots,reference.lots,row.file+' RRS-05 parcel owners and rows');
  assert.deepEqual(actual.items.filter(i=>i.parcelId!==direct.freeYard),
    reference.items.filter(i=>i.parcelId!==restored.freeYard),row.file+' RRS-05 parcel artwork geometry');
  const free=comparison(actual.free,reference.free);
  const totals={owners:actual.lots.length,parcel:actual.items.length-actual.free.length,
    free:actual.free.length,savedFree:canvas.decorations?.length??0,items:actual.items.length};
  if (row.stage==='RDA-12J') assert.equal(totals.items,row.original);
  return {file:row.file,fixture:data.sha256,reader:later.length?'later scene':'direct',
    laterFields:later,...totals,matched:Object.fromEntries(Object.entries(actual).map(([k,v])=>[k,digest(v)])),
    restoredFree:free};
}

function summarize(rows) {
  assert.equal(rows.length,22);
  const sum=key=>rows.reduce((n,row)=>n+row[key],0);
  const readers=rows.filter(r=>r.reader==='direct').length;
  const total={maps:rows.length,readers,laterScenes:rows.length-readers,owners:sum('owners'),parcel:sum('parcel'),
    free:sum('free'),savedFree:sum('savedFree'),items:sum('items'),exactFree:rows.filter(r=>r.restoredFree.exact).length,
    sharedFree:rows.reduce((n,row)=>n+row.restoredFree.sharedCount,0),
    restoredFree:rows.reduce((n,row)=>n+row.restoredFree.count,0)};
  assert.equal(total.readers,10);
  assert.equal(total.free,5162);
  assert.equal(total.savedFree,2);
  assert.equal(total.exactFree,2);
  assert.equal(total.sharedFree,697);
  assert.equal(total.restoredFree,22666);
  assert.deepEqual([...new Set(rows.flatMap(r=>r.restoredFree.sharedKinds))].sort(),[...stable].sort());
  assert.deepEqual([...new Set(rows.flatMap(r=>Object.keys(r.restoredFree.changed)))].sort(),laterKinds);
  return {total,shared:[...stable].sort(),subsequent,rows};
}

module.exports={names,runMap,summarize};
