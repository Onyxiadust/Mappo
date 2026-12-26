'use strict';
// RV5-06's deterministic picking corpus. Compare the candidate's spatial
// window against a full-plan scan in the archived editor, including order.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const hash = data => require('node:crypto').createHash('sha256').update(data).digest('hex');
const [, , reference, candidate, fixtures = path.join(__dirname, '..', 'fixtures')] = process.argv;

function load(filename, archived) {
  const bytes = fs.readFileSync(filename);
  if (archived) assert.equal(hash(bytes), 'cc1eaec0656c092d9d19e2e389f6c098bf0be4ec9605f9fc11a87237cd8e5b33');
  const src = bytes.toString().split('<script>(function(){')[1].split('nwMountPreview();')[0];
  return new Function(src + '\nreturn { nwCreateEditorHost, decoratedWorld, window: nwPickWindow, pick: nwPickNativeCandidates, edge: nwSettlementEdgeHits }')();
}

const old = load(reference, true), api = load(candidate);
const read = (dir, name, digest) => {
  const bytes = fs.readFileSync(path.join(dir, name + '.mappo.json'));
  assert.equal(hash(bytes), digest, name);
  return new Uint8Array(bytes);
};
const west = read(fixtures, 'Westmarch-RV5-06', '6eafa0929da5e766c8ed3b8e71acec71df2b83d5d3662cb745df8466570506ed');
const oldMap = read(fixtures, 'Old-Trails-RDA-15A', 'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611');
const bank = read(__dirname, 'Bank-Fit-Bridges', 'ea40016807b4426dea819295fb84084c01e22ecb38a201987fb6068557eec5f2');
const parse = bytes => JSON.parse(new TextDecoder().decode(bytes));
const out = api.decoratedWorld(west, 70), doc = parse(out);
assert.equal(doc.canvas.decorationDensity, 70);
assert.deepEqual(doc.project, parse(west).project);
assert.deepEqual(doc, parse(old.decoratedWorld(west, 70)));
assert.deepEqual(parse(api.decoratedWorld(oldMap, 70)), parse(old.decoratedWorld(oldMap, 70)));
const open = bytes => {
  const h = api.nwCreateEditorHost();
  h.open(bytes);
  return h;
};
const first = open(out), second = open(first.save());
for (const key of ['project', 'canvas', 'palette', 'scatter', 'formatVersion']) {
  assert.deepEqual(second.view().document[key], first.view().document[key], key);
}
console.log('PASS Studio handoff parity on Westmarch and Old Trails, Westmarch editor round trip');

// Keep the original sequence, including perturbations just inside and
// outside the 12-pixel hit radius and occasional arbitrary map coordinates.
let seed = 59;
const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
const choose = arr => arr[Math.floor(rand() * arr.length)];
let n = 0, nonempty = 0, bridges = 0;
for (const [name, host] of [['Westmarch', first], ['Old Trails', open(oldMap)], ['Bank Fit', open(bank)]]) {
  const {plan, document} = host.view();
  const allowed = new Set(document.project.world.entities.map(e => e.id));
  const mask = new Set([...allowed].filter((v, i) => i % 3));
  const features = [
    ...plan.areas.flatMap(a => a.polygons.flatMap(v => [v.outer[0], ...(v.holes || []).map(x => x[0])])),
    ...plan.junctions.map(j => j.position),
    ...[...plan.roads, ...plan.paths].flatMap(row => row.points)
  ];
  function check(p, zoom, kind = 'auto') {
    const cam = {zoom}, local = api.window(plan, p, zoom);
    const a = old.pick(plan, p, cam, kind), b = api.pick(local, p, cam, kind);
    assert.deepEqual(a, b);
    if (a.length) nonempty++;
    if (a.some(x => x.kind === 'bridgeSpan')) bridges++;
    if (kind === 'auto') {
      const permit = n % 2 ? allowed : mask;
      assert.deepEqual(old.edge(plan, p, cam, permit, a), api.edge(local, p, cam, permit, b));
    }
    n++;
  }
  for (let i = 0; i < 850; i++) {
    const z = choose([.12, .25, .75, 1, 2, 5, 8, 54]), pt = choose(features);
    const d = choose([0, 0, 1.6, 5, 9, 11.999999, 12, 12.000001, 20]) / z;
    const theta = rand() * Math.PI * 2;
    check({x:pt.x + Math.cos(theta)*d, y:pt.y + Math.sin(theta)*d}, z);
    if (!(i % 8)) check({x:rand()*2000-1000, y:rand()*1600-800}, z);
  }
  for (const j of plan.junctions.slice(0, 35)) {
    for (const d of [12-1e-7, 12, 12+1e-7]) {
      check({x:j.position.x + d/5, y:j.position.y}, 5, 'junction');
    }
  }
  const spans = plan.paths.filter(v => v.kind === 'bridgeSpan');
  for (const row of [...plan.roads.slice(0, 20), ...plan.paths.slice(0, 20), ...spans]) {
    const [a, b] = row.points;
    for (const z of [.5, 8]) check({x:(a.x+b.x)/2, y:(a.y+b.y)/2}, z);
  }
  console.log(name, n, 'cumulative exact comparisons');
}
assert.deepEqual({n, nonempty, bridges}, {n:3388, nonempty:2966, bridges:52});
console.log('PASS', JSON.stringify({comparisons:n, nonempty, bridges, sha256:hash(fs.readFileSync(candidate))}));
