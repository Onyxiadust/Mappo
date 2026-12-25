// Transport for test fixtures only. The stream has no names, offsets or executable
// metadata. An independent, pinned ledger determines every byte range and path.
import assert from 'node:assert/strict';
import {linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  renameSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve, sep} from 'node:path';
import {brotliCompressSync, brotliDecompressSync, constants} from 'node:zlib';
import ledger from '../../tests/rco01/common.cjs';

const rows = [...ledger.history(), {stage:'RRS-05', sha256:ledger.reference, bytes:4633316}];
const name = row => 'MappoStudio-'+row.stage+'.html';
const files = rows.map(name).sort();
const length = rows.reduce((total, row) => total+row.bytes, 0);

function directory(path, create = false) {
  const parent = dirname(path);
  if (parent !== path) directory(parent, create);
  if (create && !lstatSync(path, {throwIfNoEntry:false})) mkdirSync(path);
  assert(lstatSync(path).isDirectory(), 'Expected directory without symbolic links: '+path);
}

function fresh(path) {
  assert(!lstatSync(path, {throwIfNoEntry:false}), 'Refusing to overwrite '+path);
}

function verify(row, bytes) {
  assert.equal(bytes.length, row.bytes, 'Wrong size for '+row.stage);
  assert.equal(ledger.sha(bytes), row.sha256, 'Wrong digest for '+row.stage);
}

function readStage(dir, row) {
  const file = join(dir, name(row));
  const stat = lstatSync(file);
  assert(stat.isFile() && stat.size === row.bytes, 'Unexpected reference file '+file);
  const bytes = readFileSync(file);
  verify(row, bytes);
  return bytes;
}

export function packHistory(inputDir, outputFile) {
  const dir = resolve(inputDir), output = resolve(outputFile);
  directory(dir);
  assert(!output.startsWith(dir+sep), 'Store the bundle outside the frozen directory');
  fresh(output);
  assert.deepEqual(readdirSync(dir).sort(), files, 'Incomplete or unexpected historical file set');
  const raw = Buffer.allocUnsafe(length);
  let offset = 0;
  for (const row of rows) offset += readStage(dir, row).copy(raw, offset);
  assert.equal(offset, length);
  // A 16 MiB window keeps adjacent ~4.5 MiB editors within reach of each other.
  const packed = brotliCompressSync(raw, {params:{
    [constants.BROTLI_PARAM_QUALITY]:4,
    [constants.BROTLI_PARAM_LGWIN]:24
  }});
  directory(dirname(output), true);
  const work = mkdtempSync(join(dirname(output), '.history-'));
  try {
    const temp = join(work, 'history.br');
    writeFileSync(temp, packed, {flag:'wx'});
    linkSync(temp, output); // Exclusive publication, including concurrent pack attempts.
  } finally {
    rmSync(work, {recursive:true, force:true});
  }
}

export function unpackHistory(inputFile, destDir) {
  const input = resolve(inputFile), dest = resolve(destDir);
  directory(dirname(input));
  fresh(dest);
  const stat = lstatSync(input);
  assert(stat.isFile() && stat.size > 0 && stat.size <= length, 'Unexpected historical bundle');
  const packed = readFileSync(input);
  const {buffer, engine} = brotliDecompressSync(packed, {info:true, maxOutputLength:length});
  assert.equal(engine.bytesWritten, packed.length, 'Trailing historical bundle data');
  assert.equal(buffer.length, length, 'Wrong historical bundle length');

  directory(dirname(dest), true);
  const work = mkdtempSync(join(dirname(dest), '.history-'));
  try {
    let offset = 0;
    for (const row of rows) {
      const bytes = buffer.subarray(offset, offset+row.bytes);
      verify(row, bytes);
      writeFileSync(join(work, name(row)), bytes, {flag:'wx'});
      readStage(work, row);
      offset += row.bytes;
    }
    fresh(dest);
    renameSync(work, dest);
  } finally {
    rmSync(work, {recursive:true, force:true});
  }
}
