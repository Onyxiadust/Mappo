// Export a fresh, buildable tree with no prior editor, historical tool or test fixture.
import assert from 'node:assert/strict';
import {copyFileSync,existsSync,lstatSync,mkdirSync,readdirSync} from 'node:fs';
import {resolve,join,dirname,relative,isAbsolute,sep} from 'node:path';
import selector from '../current-preview.cjs';
const root=resolve(import.meta.dirname,'../../..');
const {referencePath,nativePath}=selector.currentPreview();
const out=resolve(process.argv[2]??join(root,'artifacts/preview-source'));
assert(!existsSync(out),'Use a new output directory');
const allowed=['src/native','src/consolidation','scripts/development/consolidation'];
for(const dir of allowed){
  const rel=relative(join(root,dir),out);
  assert(isAbsolute(rel)||rel.split(sep)[0]==='..','Destination is inside the input tree');
}
let copied=0;
function copy(file){
  // Matches stageSources. This generated qualification cache is never an input.
  if(file===join('src/native','inactive-2k'))return;
  const from=join(root,file),to=join(out,file);
  const stat=lstatSync(from);
  if(stat.isDirectory()){
    for(const child of readdirSync(from).sort())copy(join(file,child));
    return;
  }
  assert(stat.isFile(),'Expected regular source '+file);
  assert(file==='rollback/MappoStudio-before-F.html'||file==='scripts/development/current-preview.cjs'||
    /\.(?:m?js|json)$/.test(file),'Unexpected source '+file);
  mkdirSync(dirname(to),{recursive:true});
  copyFileSync(from,to);
  copied++;
}
for(const path of ['package.json','rollback/MappoStudio-before-F.html',
  'scripts/development/current-preview.cjs',selector.locatorPath,referencePath,nativePath,
  'scripts/development/native-playable.mjs','scripts/development/native-standalone.mjs',...allowed])copy(path);
console.log('Exported',copied,'preview inputs to',out);
