// Fresh pages, settled workers, normal timestamps. No file picker or disk in the score.
const {input,read,assert,workspace,fixed}=require('./common.cjs');
const {pathToFileURL}=require('node:url');
const [a,b,engine,round='AB',n='5',...maps]=process.argv.slice(2);
(async()=>{
 const br=await require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
  for(const map of maps.length?maps:['Small','Aurelis','Crownreach']){
   const env={},errors=[];
   for(const side of round){
    const file=side==='A'?a:b;
    const pin=input(file,side).sha256;
    const p=await br.newPage({offline:true,viewport:{width:1280,height:800},deviceScaleFactor:1});
    env[side]={p,pin};
    p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    p.setDefaultTimeout(150000);
    await p.goto(pathToFileURL(file).href);
    await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
    await p.evaluate(({text,workspace,fixed})=>{
     Mappo.world.importArchive({text,replace:true});
     window.timed=async()=>{
      const start=Date.now(),t=performance.now();
      const value=Mappo.world.exportArchive(workspace);
      const save=performance.now()-t,end=Date.now();
      const d=JSON.parse(value),when=Date.parse(d.savedAt);
      const normalized=value.replace('"savedAt":'+JSON.stringify(d.savedAt),'"savedAt":'+JSON.stringify(fixed));
      const u=new TextEncoder().encode(normalized);
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u)),b=>b.toString(16).padStart(2,'0')).join('');
      return {save,bytes:u.length,hash,when,fresh:when>=start-5&&when<=end+5,rev:+document.querySelector('#nw-revision').textContent,
       history:Mappo.edit.history(),workspace:d.workspace,ready:document.querySelector('#nw-map').dataset.rwReady};
     };
    },{text:read(map).toString(),workspace,fixed});
    await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
    await p.evaluate(()=>timed());
   }
   let hash;
   for(let i=0;i<+n;i++)for(const side of i%2?[...round].reverse():round){
    const {p,pin}=env[side];await p.bringToFront();
    const r=await p.evaluate(()=>timed());
    assert(r.fresh);assert.equal(r.ready,'true');assert.equal(r.rev,2);assert.equal(r.history.bytes,0);
    assert.deepEqual(r.workspace,workspace);assert.deepEqual(errors,[]);
    hash??=r.hash;assert.equal(r.hash,hash);
    console.log(JSON.stringify({engine,version:br.version(),map,side,pin,round,i,...r}));
   }
   for(const {p}of Object.values(env))await p.close();
   assert.deepEqual(errors,[]);
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
