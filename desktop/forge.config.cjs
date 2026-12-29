'use strict';
const path=require('node:path');
const {identity,verifyInput}=require('./packaging/identity.cjs');
const keep=new Set(['main.cjs','policy.cjs','lifecycle.cjs','files.cjs','preload.cjs','recent.cjs','storage.cjs','health.cjs','package.json']);
module.exports={
  packagerConfig:{
    name:'MappoStudio',tmpdir:false,executableName:'MappoStudio',asar:true,prune:false,
    electronZipDir:process.env.RST_ZIPS,extraResource:[process.env.RST_EDITOR],
    ignore:relative=>!!relative&&!keep.has(relative.replace(/^[\\/]/,''))
  },
  hooks:{
    packageAfterCopy:async(_config,build)=>{
      const fs=require('node:fs');
      const p=require('./package.json');
      require('node:assert/strict').equal(verifyInput(path.dirname(process.env.RST_EDITOR)),process.env.RST_EDITOR);
      const {name,productName,version,description,main}=p;
      fs.writeFileSync(path.join(build,'package.json'),JSON.stringify({name,productName,version,description,main,private:true,editor:identity},null,2)+'\n');
    }
  }
};
