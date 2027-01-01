// Run against the actual standalone and original map bytes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createCanvas, Path2D, DOMMatrix, ImageData, Canvas } = require('@napi-rs/canvas');

const [, , file, fixtures] = process.argv;
assert(file && fixtures, 'usage: node shoreline.cjs <standalone.html> <maps-directory>');
Object.assign(globalThis, { Path2D, DOMMatrix, ImageData, OffscreenCanvas: Canvas,
  document: { createElement: () => createCanvas(1, 1) } });
const source = fs.readFileSync(file, 'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
const api = new Function(source + `;return {
  nwCreateEditorHost, nwPngScene, nwScatterPresentation, yardModel, freeYard,
  checkPlacementTags, decorTabs, placementTags, lifeSizes, yardUpdate, NW_CANVAS_SCHEMA
}`)();
const bytes = fs.readFileSync(path.join(fixtures, 'Old-Trails-RDA-15A.mappo.json'));
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611');
function open(data) {
  const host = api.nwCreateEditorHost();
  host.open(new Uint8Array(data));
  return host;
}
function layout(host) {
  const s = api.nwPngScene(host.view());
  const scatter = api.nwScatterPresentation(s.scatter, s.project, s.palette).instances;
  return api.yardModel(s.plan, s.project, s.scatter, scatter, s.appearance).lots.get(api.freeYard).rows;
}
const host = open(bytes);
const scene = api.nwPngScene(host.view());
assert(!scene.appearance.landscapeEdited && !scene.appearance.decorations?.length);
const rows = layout(host);
const rocks = records => records.filter(r => r.kind === 'scree');
const groups = rocks(rows);
assert(groups.length > 0, 'Old Trails lost automatic Scattered rocks');
assert.equal(rows.filter(r => r.kind === 'riverstone').length, 3);
assert.equal(rows.filter(r => r.kind === 'outcrop').length, 64);
api.checkPlacementTags(api.decorTabs, api.placementTags);
const rule = api.placementTags.scree;
assert.equal(rule.mode, 'landscape');
assert.equal(rule.site, 'cluster');
assert(rule.near.includes('outcrop'));
for (const tag of ['river', 'freshwater', 'rocky']) assert(rule.tags.includes(tag), tag);
console.log('PASS Old Trails automatic Scattered rocks', groups.length, 'River stone 3, Boulder 64');

const radius = row => Math.hypot(...api.lifeSizes[row.kind]) * row.scale / 2 + .14;
function checkCompanions(records) {
  const parents = records.filter(r => r.kind === 'outcrop');
  for (const r of rocks(records)) {
    assert(parents.some(p => {
      const gap = Math.hypot(p.x - r.x, p.y - r.y) - radius(p) - radius(r);
      return p.variant === r.variant && gap > .29 && gap < .85;
    }), 'each group must accompany a boulder without intersecting it');
  }
}
checkCompanions(rows);

// Block a known live site on a straight bank. Even a road touching only the
// edge of the rotating footprint must exclude the candidate at its centre.
const rect = (x, y, w, h) => [{x, y}, {x:x+w, y}, {x:x+w, y:y+h}, {x, y:y+h}];
const area = (kind, outer, id = 'e:test:10') => ({kind, id, polygons:[{outer, holes:[]}]});
const river = {...area('waterBody', rect(-180, -12, 360, 24), 'e:test:9'), waterKind:'river'};
const base = {...scene.plan, areas:[river], roads:[], paths:[],
  bounds:{minX:-300, minY:-300, maxX:300, maxY:300}};
const empty = {...scene.project, world:{...scene.project.world, entities:[], relations:[], policies:{}}};
const settings = {...scene.appearance, objects:[], decorationDensity:100};
function survey(changes = {}, controls = {}, obstacles = [], policies = {}) {
  const project = {...empty, world:{...empty.world, policies}};
  return api.yardModel({...base, ...changes}, project, scene.scatter, obstacles,
    {...settings, ...controls}).lots.get(api.freeYard).rows;
}
const full = survey();
const candidates = rocks(full);
assert(candidates.length > 0);
checkCompanions(full);
for (const r of candidates) {
  const distance = Math.hypot(Math.max(0, Math.abs(r.x)-180), Math.max(0, Math.abs(r.y)-12));
  assert(distance > radius(r) + .09, 'rotating footprint must be dry');
}
assert.deepEqual(survey({}, {decorationDensity:0}), []);
assert.deepEqual(survey({}, {landscapeEdited:true, decorations:[]}), []);
assert.deepEqual(survey({}, {groundDetail:0, groundCoverage:0}), full);
assert.deepEqual(rocks(survey({}, {}, [], {locks:[{targetId:river.id}]})), []);
assert.deepEqual(rocks(survey({areas:[{...river, waterKind:'ocean'}]})), []);
const reverse = {...river, polygons:[{outer:[...river.polygons[0].outer].reverse(), holes:[]}]};
assert(rocks(survey({areas:[reverse]})).length > 0);
const target = candidates.find(r => Math.abs(r.x) < 165);
assert(target, 'need a straight dry bank');
const {x, y} = target;
const checkAbsent = (records, kind) => {
  assert(!rocks(records).some(r => Math.hypot(r.x-x, r.y-y) < 1e-6), kind);
};
for (const kind of ['road','bridgeSpan','accessPath']) {
  const edgeY = y + Math.sign(y) * (radius(target) + .3);
  const line = {kind, id:'e:test:11', width:1, points:[{x:x-4,y:edgeY}, {x:x+4,y:edgeY}]};
  const records = survey({[kind === 'road' ? 'roads' : 'paths']:[line]});
  checkAbsent(records, kind);
  assert.equal(records.filter(r => r.kind === 'outcrop').length,
    full.filter(r => r.kind === 'outcrop').length, 'test obstruction should preserve the parent boulders');
}
for (const kind of ['waterBody', 'building', 'parcel', 'terrainBand']) {
  const obstacle = area(kind, rect(x-.2, y-.2, .4, .4));
  checkAbsent(survey({areas:[river, obstacle]}), kind);
}
const guard = area('region', rect(x-.2, y-.2, .4, .4));
checkAbsent(survey({areas:[river, guard]}, {}, [], {rules:[{targetId:guard.id, decision:'deny'}]}), 'region');
checkAbsent(survey({}, {}, [{x, y, radius:.2}]), 'scatter');
checkAbsent(survey({bounds:{...base.bounds, [y > 0 ? 'maxY' : 'minY']:y}}), 'bounds');
const max = api.NW_CANVAS_SCHEMA.properties.decorations.maxItems;
assert(full.length < max);
assert.deepEqual(survey(), full);
console.log('PASS dry clearance, companion spacing, obstacles, reversed banks, guards, density, determinism');

const changes = rows.filter(r => r !== groups.at(-1)).map(r =>
  r === groups[0] ? {...r, turn:113, density:34} : r);
function edit(records) {
  const v = host.view();
  const state = api.yardUpdate(v, api.freeYard, records);
  host.applyMove(host.previewCanvasAppearance({expectedRevision:v.revision, text:JSON.stringify(state)}), []);
  assert.deepEqual(layout(host), records);
}
assert.deepEqual(layout(open(host.save())), rows);
edit(changes);
host.undo();
assert.deepEqual(layout(host), rows);
host.redo();
assert.deepEqual(layout(host), changes);
const fresh = open(host.save());
assert.deepEqual(layout(fresh), changes);
assert.deepEqual(fresh.view().document.project, host.view().document.project);
edit([]);
assert.deepEqual(layout(open(host.save())), []);
console.log('PASS save/reopen, edits, deletion, undo/redo and intentional empty layout');
