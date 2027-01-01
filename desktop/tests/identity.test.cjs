'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {identity,directory,verifyInput} = require('../packaging/identity.cjs');
const policy = require('../policy.cjs');
const {currentPreview} = require('../../scripts/development/current-preview.cjs');

test('desktop consumes the current verified browser build',()=>{
  const {reference,filename} = currentPreview();
  assert.equal(verifyInput(),path.join(directory,filename));
  assert.equal(policy.file,filename);
  assert.equal(policy.sha,reference.sha256);
  assert.equal(identity.bytes,reference.bytes);
  assert.equal(identity.version,require('../../package.json').version);
  assert.equal(identity.name,require('../package.json').productName);
  assert.equal(identity.milestone,reference.milestone);
  assert(policy.csp.includes("script-src 'sha256-"+identity.scriptSha256+"'"));
});

test('packaging rejects stale, missing or modified preview inputs',t=>{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'mappo-preview-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const html = path.join(tmp,identity.filename);
  const other = path.join(tmp,'previous.html');
  const receipt = path.join(tmp,'receipt.json');
  // A restored CI artifact is read-only. Write independent fixture bytes.
  fs.writeFileSync(other,fs.readFileSync(path.join(directory,identity.filename)));
  assert.throws(()=>verifyInput(tmp),{code:'ENOENT'});
  fs.renameSync(other,html);
  assert.throws(()=>verifyInput(tmp),{code:'ENOENT'});
  const original = fs.readFileSync(path.join(directory,'receipt.json'));
  fs.writeFileSync(receipt,JSON.stringify({...JSON.parse(original),milestone:'STALE'}));
  assert.throws(()=>verifyInput(tmp),/milestone/);
  fs.writeFileSync(receipt,original+' ');
  assert.throws(()=>verifyInput(tmp),/Unexpected receipt/);
  fs.writeFileSync(receipt,original);
  assert.equal(verifyInput(tmp),html);
  const bytes = fs.readFileSync(html);
  bytes[0]^=1;
  fs.writeFileSync(html,bytes);
  assert.throws(()=>verifyInput(tmp),/Editor digest/);
});

test('stale or missing source and tooling stop desktop packaging',t=>{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'mappo-source-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const {verifySources} = require('../packaging/identity.cjs');
  const receipt = {inputs:{app:policy.digest('abc')},tooling:{compiler:policy.digest('def')}};
  fs.writeFileSync(path.join(tmp,'app'),'abc');
  assert.throws(()=>verifySources(receipt,tmp),{code:'ENOENT'});
  fs.writeFileSync(path.join(tmp,'compiler'),'bad');
  assert.throws(()=>verifySources(receipt,tmp),/Stale editor source compiler/);
  fs.writeFileSync(path.join(tmp,'compiler'),'def');
  verifySources(receipt,tmp);
  fs.writeFileSync(path.join(tmp,'app'),'old');
  assert.throws(()=>verifySources(receipt,tmp),/Stale editor source app/);
});
