// Only the historical REL-16E reconstruction uses these frozen sources.
// Resolve the original native graph at its original paths so that imports,
// including cycles, keep their identity. No history inputs enter the editor.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {basename,dirname,join,resolve} from 'node:path';
import {buildNativePreviewGraph} from '../native-standalone.mjs';
import {ROLLBACK_SHA256} from '../native-playable.mjs';

const hash=data=>createHash('sha256').update(data).digest('hex');
const root=resolve(import.meta.dirname,'../../..');
const native=join(root,'src/native');
const engine=join(native,'engine');
const frozen=join(import.meta.dirname,'frozen');
const original=new Set(['preview-host.js','world-archive.js','world-history-bytes.js']);

export async function historicalEngine(){
  const pins=await readFile(join(frozen,'manifest.json'));
  assert.equal(hash(pins),'2165f9400b1583db96984cb8f8297ed51d4e1aeb8236567048f0ce137e17749e','Historical engine manifest');
  assert.equal(hash(await readFile(join(root,'rollback/MappoStudio-before-F.html'))),ROLLBACK_SHA256);
  const modules=new Map();
  for(const {name,sha256} of JSON.parse(pins).modules){
    const path=join(engine,name);
    const data=await readFile(original.has(name)?join(frozen,name+'.txt'):path);
    assert.equal(hash(data),sha256,'Historical Engine F '+name);
    modules.set(path,data.toString('utf8'));
  }
  assert.equal(modules.size,57);
  return modules;
}

export async function buildHistoricalBase(){
  const modules=await historicalEngine();
  return buildNativePreviewGraph(file=>{
    const selected=join(engine,basename(file));
    return dirname(file)===native&&modules.has(selected)?selected:file;
  },file=>modules.get(file)??readFile(file,'utf8'));
}
