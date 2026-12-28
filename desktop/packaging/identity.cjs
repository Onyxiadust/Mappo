'use strict';
// Build-time only. The packaged app receives a copy of the verified identity
// inside the integrity-checked ASAR, never a path to a checkout or a sidecar.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {currentPreview,verifyPreviewIdentity} = require('../../scripts/development/current-preview.cjs');
const {NW_APP_NAME,NW_APP_VERSION,NW_SCHEMA_VERSION} = require('../../src/native/version.js');
const pins = require('./pins.json');
const preview = currentPreview();
const {milestone,filename,reference} = preview;
const identity = Object.freeze({
  name:NW_APP_NAME, version:NW_APP_VERSION, schema:NW_SCHEMA_VERSION,
  milestone, filename, bytes:reference.bytes, sha256:reference.sha256,
  scriptSha256:pins.scriptSha256, receiptSha256:pins.receiptSha256
});
const directory = path.resolve(__dirname,'../../artifacts/preview');
function regularFile(file) {
  assert(fs.lstatSync(file).isFile(),'Expected regular preview file '+file);
  return fs.readFileSync(file);
}
function verifySources(receipt,root=path.resolve(__dirname,'../..')) {
  for (const group of [receipt.inputs,receipt.tooling]) {
    for (const [file,expected] of Object.entries(group)) {
      const bytes = regularFile(path.join(root,file));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,'Stale editor source '+file);
    }
  }
}
function verifyInput(folder=directory) {
  const file = path.resolve(folder,filename);
  const bytes = regularFile(file);
  const receipt = regularFile(path.resolve(folder,'receipt.json'));
  const metadata = JSON.parse(receipt);
  verifyPreviewIdentity(path.basename(file),bytes,metadata,preview);
  assert.equal(createHash('sha256').update(receipt).digest('hex'),identity.receiptSha256,'Unexpected receipt');
  verifySources(metadata);
  assert.equal(identity.version,require('../../package.json').version,'Editor version');
  assert.equal(identity.name,require('../package.json').productName,'Desktop product');
  require('../policy.cjs').verify(bytes);
  return file;
}
module.exports = {identity,verifyInput,verifySources,directory};
if (require.main===module) {
  verifyInput();
  console.log(JSON.stringify(identity,null,2));
}
