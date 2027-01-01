'use strict';
const fs=require('node:fs');
const files={Trails:'../rrs/fixtures/Old-Trails-RDA-15A.mappo.json',Aurelis:'../rviv05/Aurelis.mappo.json',Crownreach:'../rviv06/Crownreach.json'};
const read=k=>k==='Small'?Buffer.from(JSON.stringify(require('../rviv05/cases.json').Small.doc)):fs.readFileSync(__dirname+'/'+files[k]);
const pin=(file,side)=>{
 const {opened}=require('../rco01/common.cjs'),input=opened(file);
 require('node:assert/strict').equal(input.sha256,require(side==='A'?'../rviv06/reference.json':'./reference.json').sha256);
 return input;
};
module.exports={files,read,pin};
