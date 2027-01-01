// Sequential to keep heavy browser and map loads separate. All inputs come from
// the freshly built preview directory and the checked-in fixtures.
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {check,candidate as finalRow} from '../../scripts/development/rrs/build.mjs';
const here=fileURLToPath(new URL('./',import.meta.url));
const out=resolve(here,'../../artifacts/rrs');
const fixtures=join(here,'fixtures');
const stage=n=>'MappoStudio-'+n+'.html';
const candidate=join(out,stage('RRS-05')),reference=join(out,stage('RDA-20'));
const history=JSON.parse(readFileSync(join(here,'../../scripts/development/rrs/history.json'),'utf8'));
const maps=JSON.parse(readFileSync(join(here,'maps.json'),'utf8'));
const groups={
  integrity:[['integrity.mjs'],['catalog.cjs']],
  decor:[['residential.mjs',candidate],['rda20/edges.cjs'],['rda20/guards.cjs'],['rda20/canopy.cjs'],
    ['rda18/stone-check.cjs',candidate],['rda17/road-artcheck.cjs',candidate],['rda17/road-check.cjs',candidate],
    ['rda17/persistence.cjs'],['edit.cjs'],['shoreline.cjs',candidate,fixtures]],
  history:[['../../scripts/development/rda12b/verify.mjs',stage('RDA-12B')],['rda16/check.cjs'],
    ['rda18/placement.cjs'],['rda19/check.cjs'],['rda20/canopy.cjs']],
  maps:[['matrix.cjs']],
  velocity:[['performance/picking.cjs',reference,candidate],['performance/regression.cjs',reference,candidate]],
  world:[['browser/world.cjs',candidate,join(out,stage('RDA-19'))]]
};
const selected=process.argv.slice(2);
const work=mkdtempSync(join(tmpdir(),'rrs-tests-'));
try {
  for(const row of history){
    const path=join(out,stage(row.stage));
    check(row,readFileSync(path));
    copyFileSync(path,join(work,stage(row.stage)));
  }
  check(finalRow,readFileSync(candidate));
  copyFileSync(candidate,join(work,stage(finalRow.stage)));
  for(const {file} of maps)copyFileSync(join(fixtures,file),join(work,file));
  for(const file of ['Hillside-Lanes.mappo.json','Highland-Bridges.mappo.json'])
    copyFileSync(join(here,'rda17',file),join(work,file));
  for(const key of selected.length?selected:Object.keys(groups)){
    if(!Object.hasOwn(groups,key))throw Error('Unknown suite '+key);
    const env={...process.env};
    if(key==='history')delete env.RRS_CANDIDATE;
    else env.RRS_CANDIDATE=candidate;
    for(const [file,...args] of groups[key]){
      console.log('Running',key,file);
      execFileSync(process.execPath,['--expose-gc',...(key==='world'?['--max-old-space-size=700']:[]),resolve(here,file),...args],{cwd:work,stdio:'inherit',env});
    }
    console.log('PASS suite',key);
  }
} finally {rmSync(work,{recursive:true,force:true});}
