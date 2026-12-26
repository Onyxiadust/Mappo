// Node 24 diagnostic only. Use with rv3-profile.mjs in fresh processes.
// RV3_SPATIAL_BASE=1 substitutes the pre-RV3-12 geometry module alone.
// RV3_SPATIAL_TRACE=1 additionally fingerprints ordered results and meter
// charges. Run this separately from timing to avoid distorting the sample.
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const baseline=process.env.RV3_SPATIAL_BASE==='1',trace=process.env.RV3_SPATIAL_TRACE==='1';
const hash=trace?createHash('sha256'):null;
const rows={};
globalThis.__rv312=(name,fn)=>function(...args){
 const row=rows[name]??={calls:0,ms:0,throws:0};
 const m=args[{nwGeoGridBuild:1,nwGeoGridQuery:4,nwTerrainSupports:3}[name]];
 const before=trace?m.snapshot().spent:0;
 let result;
 const start=performance.now();
 try{return result=fn(...args);}
 catch(e){row.throws++;throw e;}
 finally{
  row.ms+=performance.now()-start;
  row.calls++;
  if(trace)hash.update(JSON.stringify([name,m.snapshot().spent-before,
   name==='nwGeoGridBuild'?result?.mode:result]));
 }
};
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(!url.endsWith('/src/native/engine/world-geometry.js'))return mod;
 let source=baseline?execFileSync('git',['show','fc87497c77328c8f895d9e3a66c045c3517de384:src/native/engine/world-geometry.js'],{encoding:'utf8'}):String(mod.source);
 for(const name of ['nwGeoGridBuild','nwGeoGridQuery','nwTerrainSupports']){
  source+='\n'+name+'=globalThis.__rv312("'+name+'",'+name+');';
 }
 return {...mod,source};
}});
process.on('exit',()=>console.error(JSON.stringify({baseline,rows,digest:hash?.digest('hex')})));
