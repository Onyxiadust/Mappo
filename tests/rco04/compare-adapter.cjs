// Trusted comparison inputs only. Callers must check the file digest first.
// Resolve the lexical entry before the mount. No generated file is changed.
const assert = require('node:assert/strict');
const {createCanvas, Canvas, DOMMatrix, Path2D, ImageData} = require('@napi-rs/canvas');
const {script, parseJS} = require('../rco01/common.cjs');

function readEditor(input, names, profile, onDraw) {
  const {source} = script(input.bytes.toString('utf8'));
  let content;
  if (profile) {
    const tree = parseJS(source);
    assert.equal(tree.body.length, 1);
    const root = tree.body[0].expression.callee.body.body;
    const unit = root.find(n => n.declarations?.[0]?.id.name === '__unit0');
    assert(unit, 'Expected the compiled entry in the private editor');
    const body = unit.declarations[0].init.callee.body.body;
    assert.equal(body.at(-1).type, 'ReturnStatement');
    assert(body.at(-1).argument.properties.some(n => n.key.name === 'nwMountPreview'));
    content = source.slice(body[0].start, body.at(-1).start);
  } else {
    // History has a frozen, exact wrapper. Fail visibly if it changes.
    const prefix = '(function(){', suffix = 'nwMountPreview();\n})();';
    assert(source.startsWith(prefix) && source.endsWith(suffix));
    content = source.slice(prefix.length, -suffix.length);
  }
  assert(names.every(key => /^[a-zA-Z_$][\w$]*$/.test(key)));
  const doc = {createElement: () => createCanvas(1, 1)};
  // The draw-order suite alone observes calls after module initialization.
  // Keep the actual generator and return its original value to the caller.
  const params = ['document', 'Path2D', 'DOMMatrix', 'ImageData', 'OffscreenCanvas'];
  const args = [doc, Path2D, DOMMatrix, ImageData, Canvas];
  if (onDraw !== undefined) {
    assert.equal(typeof onDraw, 'function');
    params.push('__recordDraw');
    args.push(onDraw);
    content += `
      const __originalWord = nwDiversityWord;
      nwDiversityWord = (...fields) => {
        const result = __originalWord(...fields);
        __recordDraw(fields, result);
        return result;
      };
    `;
  }
  const run = new Function(...params,
    "'use strict';\n" + content + '\nreturn {' + names.join(',') + '};');
  return run(...args);
}
module.exports = {readEditor};
