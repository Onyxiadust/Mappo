// Run the historical RV5 probe unmodified, replacing only the new editor's startup extractor.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {compileFunction}=require('node:vm');
const {createRequire}=require('node:module');
const {opened,reference}=require('../rco01/common.cjs');
const {suite,select}=require('../rco06/rv4-select.cjs');
const [archive,editor,expected]=process.argv.slice(2);
const input=opened(editor),original=opened(archive);
assert.equal(original.sha256,'cc1eaec0656c092d9d19e2e389f6c098bf0be4ec9605f9fc11a87237cd8e5b33');
assert.equal(input.sha256,expected);
const dir=join(suite,'rv5'),file=join(dir,'compare-ink.cjs');
const probe=opened(file),scene=opened(join(dir,'scene.cjs'));
assert.equal(probe.sha256,'3633aa9b5d1cb680be9ced54e1fde17640b9104621e38771b1c737f13b66eb3c');
assert.equal(scene.sha256,'4a923337129f00b4af97be0e3f21285cad0f49750948d77938c3a8e931443fb0');
assert.equal(opened(join(suite,'Bank-Fit-Bridges.mappo.json')).sha256,'ea40016807b4426dea819295fb84084c01e22ecb38a201987fb6068557eec5f2');
const load=createRequire(file),historical=load('./scene.cjs');
function open(path){
 if(path===archive||expected===reference)return historical.open(path);
 assert.equal(path,editor);
 const {prefix,suffix}=select(input).cuts;
 const api=new Function(prefix+'\nreturn {nwCreateEditorHost,nwPngScene,nwRenderPresentation,nwComposePresentation}'+suffix)();
 const host=api.nwCreateEditorHost();
 host.open(new Uint8Array(opened(join(suite,'../fixtures/Old-Trails-RDA-15A.mappo.json')).bytes));
 const scene=()=>api.nwPngScene(host.view());
 return {api,host,scene,s:scene()};
}
const requireProbe=name=>name==='./scene.cjs'?{...historical,open}:load(name);
compileFunction(probe.bytes.toString(),['require','__dirname'],{filename:file})(requireProbe,dir);
assert.equal(opened(editor).sha256,expected);
assert.equal(opened(archive).sha256,original.sha256);
