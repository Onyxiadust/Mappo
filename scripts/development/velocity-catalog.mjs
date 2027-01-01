// Local producer. No imports of test modules, no inference of deferred policy.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {checkDispatchCatalog} from './native-push-routing.mjs';

const path='scripts/development/native-fast-catalog.json';
const anchor='32e8961dac9a0d00cde5db75bcdc5476e0182f03';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
const read=file=>readFileSync(file,'utf8');

// Deliberately narrower grammar than the separate dispatch verifier.
// Support the repository's literal, one-line test names only.
function discover(source,file){
 const names=[];
 for(const line of source.split('\n')){
  if(!/^\s*(?:test|it|describe)\b/.test(line))continue;
  assert(line.startsWith("test('"),'Unsupported registration in '+file);
  let title='',i=6;
  for(;i<line.length&&line[i]!=="'";i++){
   if(line[i]==='\\')assert.equal(line[++i],"'","Unsupported escape in "+file);
   title+=line[i];
  }
  assert(title&&line.slice(i,i+2)==="',",'Unsupported registration in '+file);
  names.push(title);
 }
 assert.equal(new Set(names).size,names.length,'Duplicate registration in '+file);
 return names;
}

export function generateCatalog(prior,source){
 const result=structuredClone(prior);
 for(const suite of result.suites){
  const titles=discover(source(suite.file),suite.file),present=new Set(titles);
  const registered=new Set([...suite.fast,...suite.deferred]);
  for(const title of registered)assert(present.has(title),'Review removed or renamed test: '+title);
  suite.fast.push(...titles.filter(title=>!registered.has(title)));
 }
 return result;
}

export function verifyCatalog(candidate,prior,source){
 // Existing route parser rediscovers names without calling discover().
 checkDispatchCatalog(candidate,source);
 const {suites,...meta}=candidate,{suites:original,...policy}=prior;
 assert.deepEqual(meta,policy,'Review baseline or routing policy changes');
 assert.deepEqual(suites.map(s=>s.file),original.map(s=>s.file),'Review suite membership');
 for(const [i,row] of suites.entries()){
  const old=original[i];
  assert.deepEqual(row.deferred,old.deferred,'Review deferrals');
  assert.deepEqual(row.fast.slice(0,old.fast.length),old.fast,'Review removed or reordered tests');
 }
}

// Only the reviewed RGEO-09T tail moves. Preserve the fixed baseline,
// push-parent ordering and all deferrals, including on later pushes.
const split=[
 ['tests/native-workbench-settlers.test.js',8],
 ['tests/native-workbench-links.test.js',3],
 ['tests/native-workbench-architecture.test.js',5],
 ['tests/native-workbench-neighborhoods.test.js',4],
 ['tests/native-workbench-valley.test.js',6],
 ['tests/native-workbench-watersheds.test.js',4],
 ['tests/native-workbench-reformation.test.js',1],
 ['tests/native-workbench-infill.test.js',1],
 ['tests/native-workbench-kingdoms.test.js',1],
 ['tests/native-workbench-serpentine.test.js',1],
];
// Preserve the same file, position, and Fast/deferred policy for each
// renamed Chromium test when checking the fixed and push-parent catalogs.
const chromiumTitles=[
 ['tests/native-browser-tiers.test.js',
  'Scout evidence requires both actual browser identities and every explicit witness',
  'Scout evidence requires one Chromium result and every explicit witness'],
 ['tests/native-current-engine.test.js',
  'Current browser gate retains five core workers and requires all thirteen isolated lanes without omissions or duplicates',
  'Current browser gate retains three core workers and requires all Chromium lanes without omissions or duplicates'],
 ['tests/native-current-engine.test.js',
  'Current aggregate binds all five active receipts and rejects false green substitutions',
  'Current aggregate binds all three active receipts and rejects false green substitutions'],
 ['tests/native-workbench.test.js',
  'Firefox placement | cancel during startup reuses the worker and checks only the latest tool',
  'Worker placement | cancel during startup reuses the worker and checks only the latest tool'],
 ['tests/native-workbench.test.js',
  'Firefox placement | map changes reload the isolated host and ignore old collision results',
  'Worker placement | map changes reload the isolated host and ignore old collision results'],
 ['tests/native-palette-rp10.test.js',
  'RE-14 preserves the 13 original and 10 RP-10 lanes within 100 workers',
  'RE-14 preserves seven core and session lanes and all five RP-10 lanes'],
 ['tests/native-palette-rp10.test.js',
  'RP-10 report counts272 actual transactions separately from pressure physics and refusals',
  'RP-10 report counts 136 actual transactions separately from pressure physics and refusals'],
];
function redistribute(catalog){
 for(const [file,before,after] of chromiumTitles){
  const suite=catalog.suites.find(s=>s.file===file);
  if(!suite)continue;
  for(const names of [suite.fast,suite.deferred]){
   const index=names.indexOf(before);
   if(index<0)continue;
   assert(!names.includes(after),'Duplicate renamed test in '+file);
   names[index]=after;
  }
 }
 if(catalog.suites.some(s=>s.file===split[0][0]))return catalog;
 const work=catalog.suites.find(s=>s.file==='tests/native-workbench.test.js');
 const titles=work.fast.splice(222);
 for(const [file,count] of split)catalog.suites.push({file,fast:titles.splice(0,count),deferred:[]});
 assert.equal(titles.length,0);
 return catalog;
}

export function update(mode){
 assert(['--check','--local'].includes(mode));
 const ci=!!(process.env.CI||process.env.GITHUB_ACTIONS);
 const fixed=redistribute(JSON.parse(git('show',anchor+':'+path)));
 const suiteFiles=git('ls-tree','-r','--name-only',anchor,'--','tests').split('\n').filter(f=>f.endsWith('.test.js'));
 const working=git('ls-files','--cached','--others','--exclude-standard','--','tests').split('\n').filter(f=>f.endsWith('.test.js'));
 assert.deepEqual(working.sort(),suiteFiles.concat(split.map(([file])=>file)).sort(),'Review new or removed suites');
 // Compare with the actual push parent so additions cannot disappear later.
 const before=process.env.GITHUB_EVENT_NAME==='push'&&ci
  ?JSON.parse(read(process.env.GITHUB_EVENT_PATH)).before:'HEAD';
 assert(before==='HEAD'||/^[0-9a-f]{40}$/.test(before));
 const prior=redistribute(JSON.parse(git('show',before+':'+path)));
 const next=generateCatalog(prior,read);
 verifyCatalog(next,fixed,read);
 verifyCatalog(next,prior,read);
 const bytes=JSON.stringify(next,null,2)+'\n';
 if(bytes===read(path))return;
 assert(mode==='--local'&&!ci,'Stale catalog. Run npm run inventory locally.');
 // Never overwrite unrelated edits, including manual reclassification.
 const existing=JSON.parse(read(path));
 const partial=generateCatalog(existing,read);
 assert.deepEqual(partial,next,'Unexpected manual catalog edits');
 const temp=path+'.'+process.pid+'.tmp';
 try{writeFileSync(temp,bytes,{flag:'wx'});renameSync(temp,path);}finally{rmSync(temp,{force:true});}
 console.log('Updated '+path+' — include it with the test changes.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)update(process.argv[2]);
