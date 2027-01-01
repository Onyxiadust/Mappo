import assert from 'node:assert/strict';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, symlinkSync, truncateSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {brotliCompressSync, brotliDecompressSync, constants} from 'node:zlib';
import ledger from '../rco01/common.cjs';
import {packHistory, unpackHistory} from '../../scripts/development/frozen-history.mjs';

const source = new URL('../../scripts/development/frozen-history.mjs', import.meta.url);
const encode = input => brotliCompressSync(input, {params:{[constants.BROTLI_PARAM_QUALITY]:1}});

// Exercise the unchanged transport with tiny stand-ins for the 52 intermediates.
// Only this disposable module tree sees the miniature ledger. Production callers
// have no override for the actual stage pins or the 4,633,316-byte final editor.
async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(),'rdg05-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const dir = join(root, 'stages'), packed = join(root, 'history.br'), dest = join(root, 'copy');
  const module = join(root, 'scripts/development/frozen-history.mjs');
  mkdirSync(dir);
  mkdirSync(join(root, 'scripts/development'), {recursive:true});
  mkdirSync(join(root, 'tests/rco01'), {recursive:true});
  copyFileSync(source, module);
  const rows = ledger.history().map(({stage}) => {
    const data = Buffer.from('miniature '+stage);
    writeFileSync(join(dir, 'MappoStudio-'+stage+'.html'), data);
    return {stage, bytes:data.length, sha256:ledger.sha(data)};
  });
  const final = Buffer.alloc(4633316, 'f');
  writeFileSync(join(dir, 'MappoStudio-RRS-05.html'), final);
  writeFileSync(join(root, 'tests/rco01/common.cjs'),
    'module.exports={history:()=>'+JSON.stringify(rows)+',reference:"'+ledger.sha(final)+
    '",sha:data=>require("node:crypto").createHash("sha256").update(data).digest("hex")};');
  return {root, dir, packed, dest, codec:await import(pathToFileURL(module).href)};
}

test('real historical ledger rejects a substitute set even with the right filenames', async t => {
  const {dir, packed, dest, codec} = await fixture(t);
  assert.throws(() => packHistory(dir, packed), /Unexpected reference file/);
  assert(!existsSync(packed));
  codec.packHistory(dir, packed);
  assert.throws(() => unpackHistory(packed, dest), /Wrong historical bundle length/);
  assert(!existsSync(dest));
});

test('roundtrip preserves every file and refuses stale output paths', async t => {
  const {dir, packed, dest, codec} = await fixture(t);
  codec.packHistory(dir, packed);
  const saved = readFileSync(packed);
  assert.throws(() => codec.packHistory(dir, packed), /overwrite/);
  assert.deepEqual(readFileSync(packed), saved);
  codec.unpackHistory(packed, dest);
  assert.deepEqual(readdirSync(dest).sort(), readdirSync(dir).sort());
  for (const file of readdirSync(dir)) {
    assert(readFileSync(join(dir,file)).equals(readFileSync(join(dest,file))));
  }
  assert.throws(() => codec.unpackHistory(packed, dest), /overwrite/);
  assert.throws(() => codec.packHistory(dir, join(dir,'history.br')), /outside/);
});

test('packing rejects extra, missing, truncated, corrupted and linked files', async t => {
  const {root, dir, packed, codec} = await fixture(t);
  const file = join(dir,'MappoStudio-RDA-20.html'), bytes = readFileSync(file);
  const extra = join(dir,'.stale');
  writeFileSync(extra, bytes);
  assert.throws(() => codec.packHistory(dir, packed), /file set/);
  rmSync(extra);
  rmSync(file);
  assert.throws(() => codec.packHistory(dir, packed), /file set/);
  writeFileSync(file, bytes.subarray(1));
  assert.throws(() => codec.packHistory(dir, packed), /Unexpected reference file/);
  writeFileSync(file, Buffer.alloc(bytes.length));
  assert.throws(() => codec.packHistory(dir, packed), /Wrong digest/);
  rmSync(file);
  const target = join(root, 'replacement');
  writeFileSync(target, bytes);
  symlinkSync(target, file);
  assert.throws(() => codec.packHistory(dir, packed), /Unexpected reference file/);
  assert(!existsSync(packed));
});

test('restore rejects malformed, oversized or altered streams without exposing partial files', async t => {
  const {root, dir, packed, dest, codec} = await fixture(t);
  codec.packHistory(dir, packed);
  const bytes = readFileSync(packed), raw = brotliDecompressSync(bytes);
  function reject(data, reason) {
    writeFileSync(packed, data);
    assert.throws(() => codec.unpackHistory(packed, dest), reason);
    assert(!existsSync(dest));
    assert(!readdirSync(root).some(file => file.startsWith('.history-')));
  }
  reject(bytes.subarray(0, bytes.length-1));
  reject(Buffer.concat([bytes, bytes]), /Trailing/);
  reject(encode(raw.subarray(1)), /Wrong historical bundle length/);
  reject(encode(Buffer.concat([raw, Buffer.from('x')])), {code:'ERR_BUFFER_TOO_LARGE'});
  raw[raw.length-1] ^= 1;
  reject(encode(raw), /Wrong digest for RRS-05/);
  truncateSync(packed, raw.length+1);
  assert.throws(() => codec.unpackHistory(packed,dest), /Unexpected historical bundle/);
});

test('symbolic links in bundle and output paths cannot redirect restore', async t => {
  const {root, dir, packed, dest, codec} = await fixture(t);
  codec.packHistory(dir, packed);
  const linked = join(root, 'linked');
  symlinkSync(packed, linked);
  assert.throws(() => codec.unpackHistory(linked,dest), /Unexpected historical bundle/);
  symlinkSync(dir, dest, 'dir');
  assert.throws(() => codec.unpackHistory(packed, dest), /overwrite/);
  assert.throws(() => codec.unpackHistory(packed, join(dest, 'copy')), /symbolic links/);
  assert(!existsSync(join(dir, 'copy')));
});
