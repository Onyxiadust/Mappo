const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createCanvas, Path2D, DOMMatrix, ImageData, Canvas} = require('@napi-rs/canvas');
Object.assign(globalThis, {
  Path2D, DOMMatrix, ImageData, OffscreenCanvas: Canvas, document: {createElement: () => createCanvas(1, 1)}
});
const bytes = fs.readFileSync(path.join(__dirname, '../../fixtures/Old-Trails-RDA-15A.mappo.json'));
function open(file) {
  const source = fs.readFileSync(file, 'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
  const api = new Function(source + '\nreturn {nwCreateEditorHost,nwPngScene,nwRenderPresentation,nwComposePresentation}')();
  const host = api.nwCreateEditorHost();
  host.open(new Uint8Array(bytes));
  const scene = () => api.nwPngScene(host.view());
  return {api, host, scene, s:scene()};
}
module.exports = {open, createCanvas, assert};
