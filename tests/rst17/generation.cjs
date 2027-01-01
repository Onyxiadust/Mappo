'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {NW_PUBLIC_API_VERSION} = require('../../src/native/version.js');

// Run the two repository-owned reference examples in one console scope on
// the mounted editor. The second example builds on the first one's recipe.
async function checkTownExamples(page) {
  const path = join(__dirname, '../../docs/api', NW_PUBLIC_API_VERSION, 'reference.md');
  const text = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
  const blocks = [...text.matchAll(/<!-- town-example:([a-z-]+) -->\n```js\n([\s\S]*?)\n```/g)];
  assert.deepEqual(blocks.map(match => match[1]), ['advanced', 'anchors']);
  const source = blocks.map(match => match[2]).join('\n');
  const result = await page.evaluate(source => {
    const before = Mappo.world.getSnapshot().revision;
    const run = Function('"use strict";\n' + source + `
      return {
        format: inspected.preset.formatVersion,
        recipe: inspected.preset.townVersion,
        buildings: preview.summary.principalBuildings,
        anchors: anchored.summary.centers.map(center => center.kind).sort(),
        anchoredRecipe: town.townVersion
      };
    `);
    const output = run();
    return {...output, unchanged: Mappo.world.getSnapshot().revision === before};
  }, source);
  assert.deepEqual(result, {
    format: 58, recipe: 3, buildings: 18,
    anchors: ['castle', 'market'], anchoredRecipe: 4, unchanged: true
  });
}

module.exports = {checkTownExamples};
