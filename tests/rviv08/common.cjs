'use strict';
const {read}=require('../rviv07e/maps.cjs'),{opened,sha}=require('../rco01/common.cjs'),assert=require('node:assert/strict');
function input(file,side){
 const archive=opened(file);
 assert.equal(archive.sha256,require(side==='A'?'../rviv07e/reference.json':'./reference.json').sha256);
 return archive;
}
const fixed='2026-12-26T12:00:00.000Z';
const workspace={schemaVersion:2,view:{camera:{x:8,y:.125,zoom:14},fitOnLoad:false}};
function make(api,now=()=>fixed){
 let i=0;
 return api.nwCreateEditorHost({now,entropy:()=>(++i).toString(16).padStart(32,'0')});
}
const cuts=(file,side)=>require('../rco06/rv4-select.cjs').select(input(file,side)).cuts;
function get(file,side){
 const {prefix,suffix}=cuts(file,side);
 return new Function(prefix+';return {nwCreateEditorHost,nwCreateStructureMeter,nwEncodeNativeDocument,nwCreateRecoverySlot,nwCreatePublicApi,nwEmptyCanvas,styledDecoration};'+suffix)();
}
module.exports={input,read,sha,make,cuts,get,assert,workspace,fixed};
