'use strict';
// Build tools only. These modules are never shipped to the editor or desktop main.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {digest}=require('../policy.cjs');
const {FuseVersion,FuseV1Options:F,FuseState,flipFuses,getCurrentFuseWire}=require('@electron/fuses');
function settings(win){
 return {
  version:FuseVersion.V1, strictlyRequireAllFuses:true,
  [F.RunAsNode]:false,
  [F.EnableCookieEncryption]:win,
  [F.EnableNodeOptionsEnvironmentVariable]:false,
  [F.EnableNodeCliInspectArguments]:false,
  [F.EnableEmbeddedAsarIntegrityValidation]:win,
  [F.OnlyLoadAppFromAsar]:true,
  [F.LoadBrowserProcessSpecificV8Snapshot]:false,
  [F.GrantFileProtocolExtraPrivileges]:false,
  [F.WasmTrapHandlers]:true
 };
}
async function apply(exe,win){
 assert.equal(await flipFuses(exe,settings(win)),1);
}
async function verify(exe,archive,win){
 const actual=await getCurrentFuseWire(exe),expected=settings(win);
 assert.equal(actual.version,FuseVersion.V1);
 assert.equal(Object.keys(actual).length,10);
 for(const [key,val] of Object.entries(expected)){
  if(!/^\d+$/.test(key))continue;
  assert.equal(actual[key],val?FuseState.ENABLE:FuseState.DISABLE,F[key]);
 }
 console.log('PASS 9 Electron fuses',Object.entries(actual).filter(([k])=>F[k]).map(([k,v])=>F[k]+'='+String.fromCharCode(v)).join(' '));
 if(win){
  const {NtExecutable,NtExecutableResource}=require('resedit');
  const res=NtExecutableResource.from(NtExecutable.from(fs.readFileSync(exe)));
  const entries=res.entries.filter(r=>r.type==='INTEGRITY'&&r.id==='ELECTRONASAR');
  assert.equal(entries.length,1);
  const value=digest(require('@electron/asar').getRawHeader(archive).headerString);
  assert.deepEqual(JSON.parse(Buffer.from(entries[0].bin).toString()),[{file:'resources\\app.asar',alg:'SHA256',value}]);
  console.log('PASS Windows embedded archive header',value);
 }
}
module.exports={apply,verify};
