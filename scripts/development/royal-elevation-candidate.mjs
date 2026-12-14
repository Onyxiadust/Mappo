// Offline admission candidate only. The standard compiler and manifest stay closed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {basename,dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildPlayable,currentEngineInventory} from './native-playable.mjs';
import {buildNativePreviewGraph} from './native-standalone.mjs';

const native=resolve(import.meta.dirname,'../../src/native'),engine=resolve(native,'engine');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function enableTrial(source){
 const gate='const NW_TERRAIN_ADMISSION=false;';
 assert.equal(source.split(gate).length,2,'Expected exactly one closed terrain gate');
 return source.replace(gate,'const NW_TERRAIN_ADMISSION=true;');
}
export async function terrainCandidate(standard){
 const current=await buildPlayable();
 if(standard!==undefined)assert(hash(current)===hash(standard),'Trial input differs from maintained build');
 const inventory=await currentEngineInventory();
 const names=new Set(inventory.modules.map(row=>row.name));
 const candidate=await buildNativePreviewGraph(
  file=>dirname(file)===native&&names.has(basename(file))?resolve(engine,basename(file)):file,
  async file=>{
   const text=await readFile(file,'utf8');
   return file===resolve(engine,'world-structure.js')?enableTrial(text):text;
  });
 assert(candidate===enableTrial(current),'Trial has other changes beyond terrain admission');
 const receipt={standardSha256:hash(current),sha256:hash(candidate),bytes:Buffer.byteLength(candidate)};
 console.log('ELEVATION_CANDIDATE',JSON.stringify(receipt));
 return {candidate,receipt};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const {candidate,receipt}=await terrainCandidate();
 assert.deepEqual((await terrainCandidate()).receipt,receipt);
 const dir=resolve(import.meta.dirname,'../../artifacts/elevation-trial');
 await mkdir(dir,{recursive:true});
 const file=resolve(dir,'MappoStudio-Elevation-Trial.html');
 await writeFile(file,candidate);
 assert.equal(hash(await readFile(file)),receipt.sha256);
 await writeFile(resolve(dir,'manifest.json'),JSON.stringify(receipt,null,2)+'\n');
}
