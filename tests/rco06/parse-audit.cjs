// Preload only in a diagnostic compiler process. Never used to build a product.
'use strict';
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
const parse = acorn.parse;
const counts = {parses:0, parsedBytes:0};
acorn.parse = function(text, options) {
  counts.parses++;
  counts.parsedBytes += Buffer.byteLength(text);
  return parse.call(this, text, options);
};
process.on('exit', () => process.stderr.write(JSON.stringify(counts)+'\n'));
