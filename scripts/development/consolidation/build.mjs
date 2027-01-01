// Validate the full checkout first. The actual compiler then runs in a fresh
// directory with read permission limited to its source-only snapshot.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, renameSync, lstatSync} from 'node:fs';
import {join, resolve, dirname, relative, sep} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {currentEngineInventory} from '../native-playable.mjs';

const root = resolve(import.meta.dirname,'../../..');
const compiler = 'scripts/development/consolidation/compile.mjs';
const shell = 'scripts/development/native-standalone.mjs';
const digest = data => createHash('sha256').update(data).digest('hex');
const rox = process.argv.includes('--rox');
const preview = process.argv.includes('--preview');
assert(!(preview && rox), 'Choose the reference or the ROX trial');
const selector = preview ? (await import('../current-preview.cjs')).default : null;
const current = selector?.locatePreview();
const interactive = preview || rox || process.argv.includes('--editor');
const camera = interactive || process.argv.includes('--camera');
const landscape = camera || process.argv.includes('--landscape');
const decorations = landscape || process.argv.includes('--decorations');
const elevation = decorations || process.argv.includes('--elevation');
const profile = interactive ? ['--editor'] : camera ? ['--camera'] : landscape ? ['--landscape'] : decorations ? ['--decorations'] : elevation ? ['--elevation'] : [];
if (rox) profile.push('--rox');
const output = join(root,rox?'artifacts/rox':preview?'artifacts/preview':interactive?'artifacts/consolidation-editor':camera?'artifacts/consolidation-camera':landscape?'artifacts/consolidation-landscape':decorations?'artifacts/consolidation-decorations':elevation?'artifacts/consolidation-elevation':'artifacts/consolidation');
const extraTools = ['link.mjs','bindings.mjs'].map(name=>'scripts/development/consolidation/'+name);
if (decorations) extraTools.push('scripts/development/consolidation/slots.mjs');
const editor = rox?'MappoStudio-ROX-01.html':preview?current.filename:interactive?'MappoStudio-RCO-07-private.html':camera?'MappoStudio-RCO-06-private.html':landscape?'MappoStudio-RCO-05-private.html':decorations?'MappoStudio-RCO-04-private.html':elevation?'MappoStudio-RCO-03-private.html':'MappoStudio-RCO-02-private.html';

export function stageSources(destination) {
  const files = {};
  function copy(path) {
    const original = join(root,path);
    assert(lstatSync(original).isFile(), 'Expected a regular input ' + path);
    const bytes = readFileSync(original);
    mkdirSync(dirname(join(destination,path)),{recursive:true});
    writeFileSync(join(destination,path),bytes,{flag:'wx'});
    files[path] = digest(bytes);
  }
  for (const path of [compiler,shell,'src/native/engine/manifest.json']) copy(path);
  if (elevation) {
    for (const tool of extraTools) copy(tool);
    copy('src/consolidation/elevation/profile.json');
    if (interactive) copy('src/consolidation/editor/profile.json');
    if (rox) copy('src/consolidation/rox/profile.json');
    if (camera) copy('src/consolidation/camera/profile.json');
    if (landscape) copy('src/consolidation/landscape/profile.json');
    if (decorations) copy('src/consolidation/decorations/profile.json');
  }
  for (const dir of ['src/native','src/consolidation']) {
    // The native qualification harness mounts its historical cache here.
    // Exclude it before any recursive read, including when it is a symlink.
    const paths = readdirSync(join(root,dir),{withFileTypes:true})
      .filter(entry => dir!=='src/native' || entry.name!=='inactive-2k')
      .flatMap(entry => entry.isDirectory()
        ? readdirSync(join(root,dir,entry.name),{recursive:true}).map(path=>join(entry.name,path))
        : [entry.name]);
    for (const path of paths.sort()) {
      if (dir==='src/consolidation') {
        const domain=path.split(sep)[0];
        if (!rox && domain==='rox') continue;
        if (!interactive && domain==='editor') continue;
        if (!camera && domain==='camera') continue;
        if (landscape && path==='entry.js') continue;
        if (!landscape && (path==='entry-landscape.js' ||
          (domain==='landscape' && path.split(sep).join('/')!=='landscape/ground-detail.js'))) continue;
        if ((!elevation && domain==='elevation') || (!decorations && domain==='decorations')) continue;
      }
      if (path.endsWith('.js')) copy(dir + '/' + path.split(sep).join('/'));
    }
  }
  return files;
}
export async function assemble() {
  // Check every pinned engine file and the protected pre-F rollback using the
  // standard verifier. The rollback is never staged or read by the compiler.
  await currentEngineInventory();
  const work = mkdtempSync(join(tmpdir(),'mappo-direct-'));
  try {
    const files = stageSources(work);
    const data = execFileSync(process.execPath,[
      '--permission','--allow-fs-read='+work,'--expose-internals',compiler,...profile
    ],{cwd:work,encoding:'utf8',maxBuffer:32*1024*1024,env:{},stdio:['ignore','pipe','pipe']});
    const {html,receipt} = JSON.parse(data);
    assert.equal(receipt.sha256,digest(html));
    assert.equal(receipt.bytes,Buffer.byteLength(html));
    for (const [file,hash] of Object.entries(receipt.inputs)) assert.equal(files[file],hash,file);
    receipt.tooling = {[compiler]:files[compiler],[shell]:files[shell],
      'src/native/version.js':files['src/native/version.js']};
    if (elevation) {
      for (const tool of extraTools) receipt.tooling[tool]=files[tool];
      for (const file of Object.keys(files)) {
        if (file.startsWith('src/consolidation/'))
          assert(receipt.inputs[file], 'Unregistered profile source '+file);
      }
    }
    if (preview) {
      assert.equal(receipt.milestone,'RCO-07');
      assert.equal(receipt.native.editor.providers,72);
      receipt.milestone=current.milestone;
      for (const path of ['scripts/development/current-preview.cjs',selector.locatorPath])
        receipt.tooling[path]=digest(readFileSync(join(root,path)));
      receipt.tooling['scripts/development/consolidation/build.mjs']=digest(readFileSync(import.meta.filename));
      receipt.tooling['scripts/development/native-playable.mjs']=digest(readFileSync(join(root,'scripts/development/native-playable.mjs')));
    }
    if (rox) {
      assert.equal(receipt.milestone,'RCO-07');
      assert.equal(receipt.native.editor.providers,72);
      assert(receipt.native.rox?.providers>0,'ROX profile is missing');
      receipt.milestone='ROX-01';
      receipt.tooling['scripts/development/consolidation/build.mjs']=digest(readFileSync(import.meta.filename));
      receipt.tooling['scripts/development/native-playable.mjs']=digest(readFileSync(join(root,'scripts/development/native-playable.mjs')));
    }
    receipt.isolation = {staged:Object.keys(files).length,htmlInputs:0,readOnly:true};
    return {html,receipt};
  } finally {
    rmSync(work,{recursive:true,force:true});
  }
}

async function run(args) {
  const verify = args.length === 1 && args[0] === '--verify';
  assert(verify || !args.length,'Expected no flags or --verify');
  const {html,receipt} = await assemble();
  const products = [[editor,html],['receipt.json',JSON.stringify(receipt,null,2)+'\n']];
  if (!verify) {
    mkdirSync(output,{recursive:true});
    for (const [name,value] of products) {
      const path = join(output,name), temp = path + '.' + process.pid + '.tmp';
      try {
        writeFileSync(temp,value,{flag:'wx'});
        renameSync(temp,path);
      } finally { rmSync(temp,{force:true}); }
    }
  }
  for (const [name,value] of products) {
    assert(readFileSync(join(output,name)).equals(Buffer.from(value)),
      name + ' differs from a fresh source-only build');
  }
  if (preview && verify) selector.verifyPreviewIdentity(editor,Buffer.from(html),receipt);
  console.log(verify ? 'Verified' : 'Built',relative(root,join(output,editor)),receipt.bytes,receipt.sha256);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args=process.argv.slice(2);
  if (preview) {
    assert.equal(args.shift(),'--preview');
    await run(args);
  } else {
    await run(args.filter(a=>!profile.includes(a)));
  }
}
