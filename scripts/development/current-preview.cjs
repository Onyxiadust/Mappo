// The build needs only the selected name. The independently reviewed pins
// are read by verification and test consumers, never by the compiler.
'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {lstatSync,readFileSync}=require('node:fs');
const {join,resolve}=require('node:path');
const checkout=resolve(__dirname,'../..');
const locatorPath='tests/current-preview.json';

function read(root,path){
 const file=join(root,path);
 assert(lstatSync(file).isFile(),'Expected a regular file '+path);
 return JSON.parse(readFileSync(file,'utf8'));
}

function locatePreview(root=checkout){
 assert(lstatSync(join(root,'tests')).isDirectory(),'Expected a regular tests directory');
 const data=read(root,locatorPath);
 assert.deepEqual(Object.keys(data),['milestone'],'Expected only a preview milestone');
 const {milestone}=data;
 assert.match(milestone,/^[A-Z]{2,8}-[0-9]{2,4}[A-Z]?$/,'Invalid preview milestone');
 const id=milestone.toLowerCase().replace('-','');
 return {milestone,id,filename:'MappoStudio-'+milestone+'.html',
  referencePath:'tests/'+id+'/reference.json',nativePath:'tests/'+id+'/native.json'};
}

function currentPreview(root=checkout){
 const current=locatePreview(root);
 assert(lstatSync(join(root,'tests',current.id)).isDirectory(),'Expected a regular preview directory');
 const reference=read(root,current.referencePath),native=read(root,current.nativePath);
 for(const pin of [reference,native]){
  assert.equal(pin.milestone,current.milestone,'Wrong preview milestone');
  assert.match(pin.sha256,/^[a-f0-9]{64}$/,'Invalid preview SHA-256');
  assert(Number.isSafeInteger(pin.bytes)&&pin.bytes>0,'Invalid preview length');
 }
 for(const key of ['inventorySha256','referenceSha256'])assert.match(native[key],/^[a-f0-9]{64}$/,'Invalid native '+key);
 return {...current,reference,native};
}

function verifyPreviewIdentity(filename,bytes,receipt,preview=currentPreview()){
 assert.equal(filename,preview.filename,'Editor filename');
 const pin=preview.reference;
 assert.equal(bytes.length,pin.bytes,'Editor length');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),pin.sha256,'Editor digest');
 for(const key of ['milestone','sha256','bytes'])assert.equal(receipt[key],pin[key],key);
}

module.exports={locatorPath,locatePreview,currentPreview,verifyPreviewIdentity};
if(require.main===module){
 const [key,...extra]=process.argv.slice(2);
 assert(!extra.length&&(!key||['milestone','id','filename','referencePath','nativePath'].includes(key)),'Unknown preview field');
 const current=currentPreview();
 console.log(key?current[key]:JSON.stringify(current));
}
