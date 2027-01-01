'use strict';
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const bindings=fs.readFileSync(path.join(__dirname,'pkg','rox_probe.js'),'utf8');
const code=fs.readFileSync(path.join(__dirname,'pkg','rox_probe_bg.wasm'));
const test=path.join(__dirname,'probe.html');
fs.writeFileSync(test,'<!doctype html><meta charset="utf-8"><title>ROX-02</title><output></output><script>\n'+bindings+
  '\nconst mode=location.hash.slice(1), real=mode==="rust", report={mode,wasm:0,js:0,fallback:0};'+
  'if(mode!=="js")try{const raw=Uint8Array.from(atob("'+code.toString('base64')+'"),c=>c.charCodeAt(0));'+
  'wasm_bindgen.initSync({module:mode==="fallback"?raw.subarray(0,5):raw});'+
  'report.value=wasm_bindgen.sum_pair(35,7);report.wasm++}catch(e){if(real)throw e;report.fallback++}'+
  'if(!report.wasm){report.value=35+7;report.js++}document.querySelector("output").value=JSON.stringify(report);</script>');
(async()=>{
  const engine='chromium';
  const b=await pw.chromium.launch();
  try{
    for(const mode of ['js','rust','fallback']){
      const p=await b.newPage({offline:true}),errors=[],requests=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(!r.url().startsWith('file:'))requests.push(r.url())});
      await p.goto(pathToFileURL(test).href+'#'+mode);
      assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
      const out=JSON.parse(await p.locator('output').textContent());
      assert.deepEqual(out,{mode,js:+(mode!=='rust'),wasm:+(mode==='rust'),fallback:+(mode==='fallback'),value:42});
      console.log(JSON.stringify({engine,version:b.version(),wasmBytes:code.length,...out,requests,errors}));
      await p.close();
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
