// node --expose-internals tests/rco06/rv4.cjs RDA-20.html editor.html editor-sha256 new-evidence.json
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {join,dirname}=require('node:path');
const {opened,sha,reference,history,writeNew}=require('../rco01/common.cjs');
const {select,inventory}=require('./rv4-select.cjs');
const {fallback,eviction}=require('./rv4-fallback.cjs');
assert.equal(process.argv.length,6);
const [archiveFile,inputFile,expected,output]=process.argv.slice(2);
const archive=opened(archiveFile),input=opened(inputFile);
assert.equal(archive.sha256,'cc1eaec0656c092d9d19e2e389f6c098bf0be4ec9605f9fc11a87237cd8e5b33');
assert.equal(input.sha256,expected,'Unexpected editor digest');
const calibration=expected===reference;
if(!calibration)assert(!history().some(row=>row.sha256===expected),'Expected the direct editor');
const {probes,digest}=inventory();
const selected=select(input);
assert.deepEqual(Object.keys(selected),probes);
const historicalOnly=probes.filter(name=>selected[name]===null);
let frozen;
if(historicalOnly.length){
 assert(!calibration);
 assert.deepEqual(historicalOnly,['boundary-check','layer']);
 // The two removed implementations remain covered against the authenticated
 // RRS-05 file. Never substitute those observations for live editor credit.
 frozen=opened(join(dirname(archive.path),'MappoStudio-RRS-05.html'));
 assert.equal(frozen.sha256,reference,'Missing reviewed RRS-05 reference');
 const prior=select(frozen);
 for(const name of historicalOnly)selected[name]=prior[name];
}
let transcript='';
const results=[];
for(const name of probes){
 const subject=historicalOnly.includes(name)?frozen:input;
 const out=execFileSync(process.execPath,['--expose-internals',join(__dirname,'rv4-run.cjs'),archive.path,subject.path,name],
  {input:JSON.stringify(selected[name]),encoding:'utf8',maxBuffer:16*1024*1024,stdio:['pipe','pipe','inherit']});
 const checks=out.trimEnd().split('\n');
 assert(checks.every(line=>line.startsWith('PASS ')),name);
 const entry='rv4/'+name+'\n'+out;
 transcript+=entry;
 process.stdout.write(entry);
 results.push({name,checks});
}
// The original RDA-20 vs RRS-05 runner's unmodified RV4 stdout, including
// probe names. An omitted conditional test or changed count also fails.
const transcriptDigest=sha(transcript);
assert.equal(transcriptDigest,'1a1b7d7cb6568ec123e37f68bcac42fb9c237c9f976c9b37ea11bcbca3700d91');
const full=fallback(selected.cuts),tiles=eviction(selected.ground);
assert.equal(inventory().digest,digest);
for(const file of [archive,input,...(frozen?[frozen]:[])])assert.equal(opened(file.path).sha256,file.sha256);
writeNew(output,{passed:true,mode:calibration?'calibration':'direct',reference,archive:archive.sha256,
 candidate:input.sha256,suite:digest,transcript:transcriptDigest,probes:results,full,tiles,
 ...(frozen?{historicalOnly,travelObservation:'document-copy',live:probes.filter(name=>!historicalOnly.includes(name))}:{})});
console.log('PASS',results.length-historicalOnly.length,'RV4 probes',calibration?'calibration':'direct',expected);
if(frozen)console.log('PASS RRS-05 historical controls only',historicalOnly,reference);
