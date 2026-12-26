// Keep the historical ownership check outside the source-only compiler.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {base,opened,reference,writeNew}=require('../rco01/common.cjs');
const index=require('../rco01/inventory/index.cjs');
const ledger=require('./ownership.json');
const [restored,receipt,output]=process.argv.slice(2);
assert.equal(process.argv.length,5,'ownership.cjs RRS-05.html receipt.json new.json');
const data=JSON.parse(opened(receipt).bytes);
const {modules}=data.native.profile;
const all=Object.keys(modules);
const final=opened(restored);
assert.equal(final.sha256,reference);
assert.equal(final.sha256,ledger.reference);
const registry=index(final.bytes.toString('utf8'));
const patch=opened(join(base,'scripts/development/rda12b/elevation.patch'));
assert.equal(patch.sha256,ledger.patchDigest);
assert.equal(patch.bytes.toString('utf8').split(/^@@ /gm).length,288);
const paths=ledger.hunks.map(row=>row.source);
assert.equal(new Set(paths).size,45);
assert.equal(new Set(ledger.hunks.filter(h=>h.pinned).map(h=>h.source)).size,20);
assert.equal(ledger.hunks.length,287);
const prior=JSON.parse(opened(join(base,'src/consolidation/elevation/profile.json')).bytes);
const used=new Set();
for(const [i,h] of ledger.hunks.entries()){
  assert.equal(h.id,i+1);
  assert(h.owners.length && h.changes.length);
  assert(data.native.order.includes(h.source));
  assert.equal(h.pinned,h.source.includes('/engine/'));
  for(const owner of h.owners){
    assert(prior.find(p=>p.native===h.source).modules.includes(owner),owner);
    assert(data.inputs['src/consolidation/elevation/'+owner]);
    used.add(owner);
  }
}
assert.deepEqual([...used].sort(),all.sort());
const revisions={};
for(const r of ledger.changes){
  assert(used.has(r.provider));
  assert.equal(registry.get(r.name)?.hash??null,r.finalHash,r.name);
  revisions[r.status]=(revisions[r.status]??0)+1;
}
assert.deepEqual(revisions,{retained:482,superseded:26});
writeNew(output,{passed:true,candidate:data.sha256,reference,sections:ledger.hunks.length,owners:45,
  pinnedOwners:20,modules:all.length,revisions,notes:'Retained includes removals. Later revisions belong to downstream renderer and UI stages.'});
console.log('PASS 287 sections, 45 native owners,',all.length,'modules and',ledger.changes.length,'final definition or removal checks');
