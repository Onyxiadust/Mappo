// Maintained development preview. The native qualification and rollback stay separate.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';

const here=dirname(fileURLToPath(import.meta.url));
const output=resolve(here,'../../../artifacts/rrs');
const manifest=readFileSync(join(here,'history.json'));
export const candidate={stage:'RRS-05',sha256:'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'};
const filename=stage=>'MappoStudio-'+stage+'.html';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

assert.equal(digest(manifest),'fc9138385d35e7ac55a205e082938f5111986153e80a26bede32bbd45f284e4f',
  'History manifest changed. Verify the reference chain before updating its digest.');
const history=JSON.parse(manifest);

export function check(row,bytes) {
  assert.equal(digest(bytes),row.sha256,row.stage+' SHA-256 mismatch');
  if(row.bytes) assert.equal(Buffer.byteLength(bytes),row.bytes,row.stage+' size');
}

// Stage only declared sources. A builder cannot use stale HTML or an undeclared
// optional module from the checkout. Python assertions must remain enabled.
function inputs(row,work) {
  assert(row.inputs.includes(row.builder));
  for(const name of row.inputs) {
    assert(/^[\w/-]+\.(?:js|cjs|py|sha256)$/.test(name) && !name.startsWith('/'));
    const path=join(work,name);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,readFileSync(join(here,'stages',name)),{flag:'wx'});
  }
}
function buildStage(row,parent,html,work) {
  const file=join(work,filename(parent.stage));
  writeFileSync(file,html,{flag:'wx'});
  const python=row.builder.endsWith('.py');
  const runtime=python?(process.env.PYTHON || (process.platform==='win32'?'python':'python3')):process.execPath;
  try {
    execFileSync(runtime,python?['-E','-s','-B','-X','utf8',row.builder]:[row.builder],{cwd:work});
    return readFileSync(join(work,filename(row.stage)),'utf8').replaceAll('\r\n','\n');
  } catch(error) {
    throw new Error(row.stage+' failed in '+row.builder,{cause:error});
  } finally {
    rmSync(work,{recursive:true,force:true});
  }
}
async function recovered(row,html) {
  const {default:apply}=await import('./'+row.module);
  apply((before,after)=>{
    const at=html.indexOf(before);
    assert(at>=0 && html.lastIndexOf(before)===at,row.stage+' missing or ambiguous source anchor');
    html=html.slice(0,at)+after+html.slice(at+before.length);
  });
  return html;
}
function save(name,data) {
  mkdirSync(output,{recursive:true});
  const file=join(output,name),tmp=file+'.'+process.pid+'.tmp';
  try {
    writeFileSync(tmp,data,{flag:'wx'});
    renameSync(tmp,file);
    assert(readFileSync(file).equals(Buffer.from(data)),name+' readback');
  } finally {rmSync(tmp,{force:true});}
}
function verifyCandidate(html) {
  check(candidate,html);
  const body=html.split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
  new Function(body+'\ncheckPlacementTags(decorTabs,placementTags);return [r20CrownSurvey,r20CrownRadius];')();
}

async function main(args) {
  const [mode,end,...extra]=args;
  if(extra.length || (mode==='--through' ? !history.some(r=>r.stage===end)
    : end!==undefined || ![undefined,'--verify','--history'].includes(mode)))
    throw Error('Use --history, --verify, --through STAGE or no arguments');
  assert.equal(history.length,52);
  assert.equal(history.at(-1).stage,'RDA-20');
  const rows=end?history.slice(0,history.findIndex(r=>r.stage===end)+1):history;
  const finalName=filename(candidate.stage);
  if(mode==='--verify'){
    verifyCandidate(readFileSync(join(output,finalName),'utf8'));
  }
  const scratch=mkdtempSync(join(tmpdir(),'mappo-rrs-'));
  try {
    for(const row of rows)if(row.builder)inputs(row,join(scratch,row.stage));
    let {html}=await import('../rda12b/build.mjs');
    for(const [i,row] of rows.entries()) {
      if(row.module)html=await recovered(row,html);
      else if(row.builder)html=buildStage(row,rows[i-1],html,join(scratch,row.stage));
      else assert.equal(row.stage,'RDA-12B');
      check(row,html);
      console.log(row.stage,row.sha256);
      if(mode==='--history'||row.stage===end)save(filename(row.stage),html);
    }
    if(end)return;
    const {restoreShoreline}=await import('./shoreline.mjs');
    const final=restoreShoreline(html);
    verifyCandidate(final);
    if(mode==='--verify') {
      assert(readFileSync(join(output,finalName)).equals(Buffer.from(final)),'Clean build differs');
    } else save(finalName,final);
    console.log(candidate.stage,candidate.sha256,mode==='--verify'?'verified':'built');
  } finally {rmSync(scratch,{recursive:true,force:true});}
}
if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
  await main(process.argv.slice(2));
