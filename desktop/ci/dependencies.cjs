'use strict';
// Run with Node built-ins only, before installing the toolchain.
const assert = require('node:assert/strict');
const {readFileSync,lstatSync} = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');

function validate(manifest,lock) {
  assert.equal(manifest.private,true);
  assert.equal(lock.lockfileVersion,3);
  const root=lock.packages[''];
  for (const key of ['name','version','devDependencies']) {
    assert.deepEqual(lock[key] ?? root[key],manifest[key],key);
    assert.deepEqual(root[key],manifest[key],key);
  }
  for (const entry of [manifest,root]) {
    for (const key of ['dependencies','optionalDependencies','peerDependencies','workspaces']) {
      assert(!entry[key],'Unexpected dependency group '+key);
    }
  }
  for(const hook of ['preinstall','install','postinstall','prepare','prepublish']) {
    assert(!Object.hasOwn(manifest.scripts,hook),'Unexpected installation hook');
  }
  const exact=/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/;
  for(const [name,version] of Object.entries(manifest.devDependencies)) {
    assert.match(version,exact);
    assert.equal(lock.packages['node_modules/'+name]?.version,version,'Unpinned '+name);
  }
  const packages=Object.entries(lock.packages).filter(([key])=>key);
  assert(packages.length>0);
  for(const [key,item] of packages) {
    assert.match(key,/^(?:node_modules\/(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+\/)*node_modules\/(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i);
    assert(!item.link&&!item.hasInstallScript&&item.dev===true,'Invalid dependency '+key);
    assert.match(item.version,exact);
    const name=key.split('node_modules/').at(-1);
    assert.equal(item.resolved,'https://registry.npmjs.org/'+name+'/-/'+name.split('/').at(-1)+'-'+item.version+'.tgz',key);
    assert.match(item.integrity,/^sha512-[A-Za-z0-9+/]{86}==$/);
  }
  return packages.length;
}
function check() {
  const read=file=>{
    const path=join(__dirname,'..',file);
    assert(lstatSync(path).isFile(),'Expected a regular '+file);
    return readFileSync(path);
  };
  const lock=read('package-lock.json');
  return {packages:validate(JSON.parse(read('package.json')),JSON.parse(lock)),
    lockSha256:createHash('sha256').update(lock).digest('hex')};
}
module.exports={validate,check};
if(require.main===module)console.log(JSON.stringify(check()));
