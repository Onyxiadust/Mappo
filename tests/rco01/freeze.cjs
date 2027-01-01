// Verify every opened stage against the independently pinned historical ledger.
const {join}=require('node:path');
const {base,history,opened,reference,requireCheck,writeNew}=require('./common.cjs');
const [left,right,output]=process.argv.slice(2);
requireCheck(process.argv.length===5,'USAGE','node freeze.cjs historyA historyB new-receipt.json');
const rows=history().concat({stage:'RRS-05',sha256:reference,bytes:4633316});
const verified=[];
for(const row of rows) {
  const file='MappoStudio-'+row.stage+'.html';
  const a=opened(join(left,file)), b=opened(join(right,file));
  requireCheck(a.id!==b.id,'SAME_FILE',{file});
  requireCheck(a.sha256===row.sha256 && (!row.bytes||row.bytes===a.size) &&
    b.sha256===row.sha256 && a.bytes.equals(b.bytes),'REFERENCE_MISMATCH',{file,left:a.sha256,right:b.sha256});
  verified.push({stage:row.stage,file,bytes:a.size,sha256:a.sha256,secondSha256:b.sha256,identical:true});
}
const maps=opened(join(base,'tests/rrs/maps.json'));
writeNew(output,{format:1,revision:'09bf4802d06791925ef13eab1246653d3fbb6b73',
  node:process.version,fixturesIndex:maps.sha256,stages:verified});
console.log('PASS 52 stages and RRS-05 in distinct build directories',reference);
