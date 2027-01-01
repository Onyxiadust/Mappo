// Keep placement IDs, menu metadata, generation policy and drawing dimensions
// together in the evidence. The order within the menu and schema also matters.
const assert = require('node:assert/strict');
const {isDeepStrictEqual: equal} = require('node:util');
const {sha} = require('../rco01/common.cjs');
const {readEditor} = require('./compare-adapter.cjs');

const names = ['decorTabs', 'placementTags', 'checkPlacementTags', 'lifeSizes', 'decorStyles',
  'yardNames', 'NW_CANVAS_SCHEMA'];
const digest = value => sha(JSON.stringify(value));
function registry(api, size) {
  const {decorTabs, placementTags, checkPlacementTags, lifeSizes, decorStyles, yardNames} = api;
  const {properties, $defs} = api.NW_CANVAS_SCHEMA;
  const order = properties.decorations.items.properties.kind.enum;
  assert.deepEqual($defs.objectSettings.properties.yard, properties.decorations);
  const ids = Object.keys(placementTags).sort();
  assert.equal(ids.length, size);
  assert.deepEqual([...order].sort(), ids);
  assert.deepEqual(Object.keys(yardNames).sort(), ids);
  assert.equal(decorTabs.length, 3);
  checkPlacementTags(decorTabs, placementTags);
  assert.throws(() => checkPlacementTags([...decorTabs, ['Test', [['untagged']]]], placementTags), /untagged/);
  assert.throws(() => checkPlacementTags([...decorTabs, decorTabs[0]], placementTags), /duplicate/);
  const rows = {};
  for (const [tab, members] of decorTabs) {
    for (const [id, ...menu] of members) {
      const rule = placementTags[id];
      assert(rule.mode && rule.mode !== 'manual' && rule.tags.length && rule.site, id);
      assert(rule.near.every(k => Object.hasOwn(placementTags, k)), id);
      rows[id] = {tab, menu, name: yardNames[id], ...rule,
        dimensions: lifeSizes[id] ?? null, variants: decorStyles[id] ?? null};
    }
  }
  return {rows, schemaOrder: order, menuOrder: Object.keys(rows)};
}

function compareCatalog(read, sequence, history, candidate, restored) {
  const baseline = registry(history, 159);
  const current = registry(candidate, 159);
  assert.deepEqual(current, baseline);
  assert.equal(digest(current), digest(baseline));
  assert.deepEqual(candidate.NW_CANVAS_SCHEMA, history.NW_CANVAS_SCHEMA);
  for (const name of ['lifeSizes', 'decorStyles', 'placementTags', 'yardNames', 'decorTabs']) {
    assert.equal(digest(candidate[name]), digest(history[name]), name + ' or key order changed');
  }
  const revisions = [];
  let previous = baseline;
  for (const stage of [...sequence, {stage: 'RRS-05', catalog: 168}]) {
    const input = read(stage.stage);
    const next = registry(readEditor(input, names, false), stage.catalog);
    const changes = {};
    assert(previous.menuOrder.every(id => Object.hasOwn(next.rows, id)));
    for (const [id, row] of Object.entries(next.rows)) {
      const before = previous.rows[id];
      if (!equal(before, row)) {
        changes[id] = {fields: before ? Object.keys(row).filter(key => !equal(row[key], before[key])) : ['added'],
          value: row};
      }
    }
    if (Object.keys(changes).length || !equal(previous.menuOrder, next.menuOrder) ||
        !equal(previous.schemaOrder, next.schemaOrder)) {
      revisions.push({stage: stage.stage, sha256: input.sha256, changes,
        menuOrder: next.menuOrder, schemaOrder: next.schemaOrder});
    }
    previous = next;
    global.gc?.();
  }
  const final = registry(restored, 168);
  assert.deepEqual(previous, final);
  assert.equal(revisions.at(-1).stage, 'RRS-05');
  assert.deepEqual(Object.keys(revisions.at(-1).changes), ['scree']);
  const additions = final.menuOrder.filter(key => !Object.hasOwn(current.rows, key));
  const changes = current.menuOrder.filter(key => !equal(current.rows[key], final.rows[key]));
  const changedRules = current.menuOrder.filter(key =>
    !equal(candidate.placementTags[key], restored.placementTags[key]));
  assert.equal(additions.length, 9);
  assert.equal(changedRules.length, 18);
  // Every original physical size must survive the later habitat updates.
  for (const id of current.menuOrder) assert.deepEqual(final.rows[id].dimensions, current.rows[id].dimensions);
  return {matched: 159, restored: 168, candidate: digest(current), final: digest(final),
    additions, changes, changedRules, baseline, revisions};
}
module.exports = {names, compareCatalog};
