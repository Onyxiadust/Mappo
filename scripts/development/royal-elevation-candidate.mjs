// Verify the actual offline editor. Never patch the gate or create a second graph.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildPlayable} from './native-playable.mjs';

export async function verifyTerrainBuild(file){
 const html=await readFile(file,'utf8');
 assert(html===await buildPlayable(),'Mounted HTML differs from the maintained editor');
 assert.equal(html.split('const NW_TERRAIN_ADMISSION=true;').length,2);
 const receipt={sha256:createHash('sha256').update(html).digest('hex'),bytes:Buffer.byteLength(html)};
 console.log('ELEVATION_CANDIDATE',JSON.stringify(receipt));
 return receipt;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const file=resolve(import.meta.dirname,'../../artifacts/native-preview/mappo-new-world.html');
 assert.deepEqual(await verifyTerrainBuild(file),await verifyTerrainBuild(file));
}
