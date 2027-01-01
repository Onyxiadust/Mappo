// Run destructive controls in disposable directories. Never modify the real artifact.
import assert from 'node:assert/strict';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {check} from '../../scripts/development/rrs/build.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const src='scripts/development/rrs',dest='artifacts/rrs';
const dir=mkdtempSync(join(tmpdir(),'rrs-negative-'));
function reject(args,pattern) {
  const p=spawnSync(process.execPath,[src+'/build.mjs',...args],{cwd:dir,encoding:'utf8'});
  assert.equal(p.status,1);
  assert.match(p.stderr,pattern);
}
try{
  cpSync(join(root,src),join(dir,src),{recursive:true});
  mkdirSync(join(dir,dest),{recursive:true});
  const candidate=join(dir,dest,'MappoStudio-RRS-05.html');
  writeFileSync(candidate,'last good file');
  for(const file of ['rda20/canopy/patch.py','rda20/canopy/crowns.js','rv404/base.sha256','rv505/hover.js']){
    const path=join(dir,src,'stages',file);
    rmSync(path);
    reject([],new RegExp('ENOENT.*'+file.replaceAll('/','[\\\\/]')));
    assert.equal(readFileSync(candidate,'utf8'),'last good file');
    cpSync(join(root,src,'stages',file),path);
    console.log('PASS missing',file,'stops build without replacing prior output');
  }
  const read=name=>readFileSync(resolve(root,dest,'MappoStudio-'+name+'.html'));
  const file=read('RRS-05');
  file[500]^=1;
  writeFileSync(candidate,file);
  reject(['--verify'],/RRS-05 SHA-256 mismatch/);
  console.log('PASS single-byte corruption rejected');
  const stages=JSON.parse(readFileSync(join(root,src,'history.json'),'utf8'));
  for(const row of stages)check(row,read(row.stage));
  assert.throws(()=>check(stages.at(-1),read('RDA-19')),/SHA-256 mismatch/);

  // Force the historical failure from the audit, independent of the main runner.
  const path=join(dir,src,'stages');
  cpSync(join(root,dest,'MappoStudio-RDA-19.html'),join(path,'MappoStudio-RDA-19.html'));
  rmSync(join(path,'rda20/canopy'),{recursive:true});
  const p=spawnSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'),
    ['-B','-X','utf8','rda20/build.py'],{cwd:path,encoding:'utf8'});
  assert.equal(p.status,1);
  assert.match(p.stderr,/FileNotFoundError: .*patch.py/);
  assert.throws(()=>readFileSync(join(path,'MappoStudio-RDA-20.html')),{code:'ENOENT'});
  console.log('PASS direct RDA-20 builder rejects missing canopy, writes no output');
} finally {rmSync(dir,{force:true,recursive:true});}
