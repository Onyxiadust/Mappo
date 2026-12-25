// Reconstruct the accepted REL-16E preview without transient survey files.
// Keep this development graph separate from the release and rollback graphs.
import {buildHistoricalBase} from './frozen-engine.mjs';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'mappo-elevation-'));
let html;
try{
 const file=join(dir,'base.html');
 await writeFile(file,await buildHistoricalBase());
 execFileSync('git',['apply','--whitespace=nowarn',fileURLToPath(new URL('elevation.patch',import.meta.url))],{cwd:dir});
 html=await readFile(file,'utf8');
}finally{await rm(dir,{recursive:true,force:true})}
export {html};
