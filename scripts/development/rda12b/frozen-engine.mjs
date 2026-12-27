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
const original=new Set(['world-matching.js','world-palette.js','world-transformation.js','world-land.js','world-artwork-updates.js','world-artwork-pack.js','world-relationships.js','preview-host.js','world-archive.js','world-history-bytes.js',
 'world-artwork.js','world-canvas.js','world-replication.js','world-scatter.js','world-structure.js','world-geometry.js']);
// These view modules are outside the 57-file engine manifest. Their original
// bytes belong only to historical reconstruction, never to a current preview.
const views=new Map([
 ['preview-export.js','e22c4c99fb7cfc69f849fe5c0d15bc4dcad5e273e2dbf4f83a80423c62cab81a'],
 ['preview-building-placement.js','28e5dd5a7d1fe3552c1bcccfc9232d89178412d2c02c14c037a3bcc3ec8668cb'],
 ['preview-style-exchange.js','6ac2d10f11c007026616e0e681ecd3f5aca5b7e0a9091647dd6c1b77374780b3'],
 ['preview-appearance-editor.js','5c03f49280c0a01653b4c4e3eb3e6c0476b9257d0dbf319a05c4f6cff0a1d375'],
 ['preview-theme-update-editor.js','c1e97eb90d043a270278790aa780ef69995be8351bf316377433f2ba11d507b3'],
 ['preview-imagery.js','dc9be553c3a01e48803b88f202e945110bce2fe6aed44ee16835b42cb9b9458c'],
 ['preview-app.js','022a469d33e0be9adce7b7aacb7b92e7d4cdfe9b15997e9ae618ab00f2d1009d'],
 ['property-survey.js','9082f81657c86fd3e8670367fd142a23c23730fe6a54bd0706887e86afe47401'],
 ['preview-property.js','4d125a420f1bc62c5061cb01533f9ac84c4e0af11e20b2bf1baf7259cc038589'],
 ['studio-regenerate.js','7e2ce662916e91c7caad1cd5e374bde839420009af1ff322e5b5263722b48d59'],
 ['preview-artwork-pack-editor.js','559f91475371f3845bd193a2b2fdbf98b855d6352c477963ec8ae1b505ce7957'],
 ['wild-country.js','366b02df817d7b2740303a33248ab08309528606dfcb6e6b709e29dc84982c01'],
 ['generation-foundation.js','6eb86fe2efad8ce50b31ad6c8d74ed2152a3547e516b232b844282a4a2a2305d'],
 ['public-api.js','cbf76fd73990965025282709b77b347dbfcf6c18e0e6023f2b2e94613b9b9987'],
 ['preview-editor-commands.js','15d7ac2274ec63b57e160bddcc884e3a9407d4e16940375bf67aa476a886eed9'],
 ['mountains.js','be2e9ea5eaf909be854231ddff9a0b3e6a37dfce3e5b328c018d36d08e7bff1d'],
 ['settlement-plan.js','88b4eced3384f079564db23863df800748a811a06381a3bdf67cd83a8281be00'],
 ['preview-creator-handbook.js','94cd3dee7bbd4da86f8d6bb6c4bf78f20ee74894b2244d8ba30b02f1851ef3ac'],
 ['preview-diagnostics.js','26383e316a741f6d4f8d000250e7b4f8088679236ed35f3e5068ce7b10252236']
]);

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
  for(const [name,pin] of views){
    const data=await readFile(join(frozen,name+'.txt'));
    assert.equal(hash(data),pin,'Historical view '+name);
    modules.set(join(native,name),data.toString('utf8'));
  }
  return modules;
}

export async function buildHistoricalBase(){
  const modules=await historicalEngine();
  return buildNativePreviewGraph(file=>{
    const selected=join(engine,basename(file));
    return dirname(file)===native&&modules.has(selected)?selected:file;
  },file=>modules.get(file)??readFile(file,'utf8'));
}
