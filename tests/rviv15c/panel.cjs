const fs=require('fs'),assert=require('node:assert/strict'),pw=require('playwright'),{pathToFileURL}=require('url'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex');
const engine=process.argv[2],file=process.env.APP,log=x=>console.log(JSON.stringify({engine,...x}));
assert.equal(hash(fs.readFileSync(file)),process.env.PIN);
const config=engine==='chromium'?{executablePath:process.env.CHROMIUM}:{};
const maps={Fernford:'Fernford-RDA-20',Old:'Old-Trails-RDA-15A',West:'Westmarch-RV5-06'};
const input=k=>{const bytes=fs.readFileSync(require('path').join(__dirname,'../rrs/fixtures',maps[k]+'.mappo.json'));assert.equal(hash(bytes),require('./fixtures.json')[maps[k]+'.mappo.json']);return JSON.parse(bytes)};
(async()=>{
 const br=await pw[engine].launch(config),errors=[];
 try{
 const p=await br.newPage({offline:true,viewport:{width:1280,height:800}}); p.setDefaultTimeout(65000);
 p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 const t=performance.now();await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 log({task:'laptop',version:br.version(),pin:process.env.PIN,ms:performance.now()-t});
 const ready=async()=>{await p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwOverview==='true'&&d.rwPrimed==='true'&&d.rwMotion==='false'},null,{timeout:95000})};
 const ui=id=>p.locator('#nw-'+id);
 const frames=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 async function capture(event,act){
  await p.evaluate(event=>{window.timer=new Promise(resolve=>window.addEventListener(event,e=>{
   const t=performance.now();let work=null,change=null;
   window.addEventListener(event,()=>work=performance.now()-t,{once:true});
   window.addEventListener('change',()=>change=performance.now()-t,{once:true});
   requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({ms:performance.now()-t,work,change,trusted:e.isTrusted})))
  },{capture:true,once:true}))},event);
  await act();const r=await p.evaluate(()=>window.timer);assert(r.trusted);return r;
 }
 const keys=(process.argv[3]||'Tiny,Old,West,High,Aurelis,Fernford,Crown,Wide').split(',');
 for(const map of keys){
 try{
 const small=['Tiny','Wide','Memory'].includes(map);
 let id;
 if(small){
  await p.setViewportSize(map==='Wide'?{width:3440,height:1440}:{width:1440,height:900});
  await p.evaluate(()=>{Mappo.world.generate({preset:'small',seed:42,name:'Audit',replace:true})});
  if(map!=='Wide')id=await p.evaluate(()=>Mappo.world.getEntities('building')[0].id);
 }else{
  await p.setViewportSize({width:1280,height:800});
  const d=input(map),b=d.project.world.entities.find(e=>e.kind==='building'&&!e.payload.label),a=b.geometry.transform;
  const ring=b.geometry.polygons[0].outer,dx=ring.reduce((s,p)=>s+p.x,0)/ring.length,dy=ring.reduce((s,p)=>s+p.y,0)/ring.length;
  id=b.id; const camera={x:a.x+Math.cos(a.rotation)*dx-Math.sin(a.rotation)*dy,y:a.y+Math.cos(a.rotation)*dy+Math.sin(a.rotation)*dx,zoom:14};
  d.workspace={schemaVersion:2,view:{camera,fitOnLoad:false}};
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(d));
 }
 await frames();await ready();const box=await ui('map').boundingBox();
 if(map==='Wide'){
  await ui('fit').click();await frames();await ready();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await p.mouse.move(x,y);
  await p.evaluate(()=>{const c=document.querySelector('#nw-map');let t;window.motion=[];c.addEventListener('pointermove',e=>{if(e.isTrusted&&e.buttons===4)window.start=true},{capture:true});function tick(u){if(window.start&&c.dataset.rwMotion==='true'){if(t!==undefined)motion.push(u-t);t=u}if(motion.length<90)requestAnimationFrame(tick)}requestAnimationFrame(tick)});
  await p.mouse.down({button:'middle'});
  for(let i=0;i<340;i++){await p.mouse.move(x+6*(12-Math.abs((i+1)%24-12)),y);await p.waitForTimeout(8);if(await p.evaluate(()=>motion.length>=90))break}
  await p.mouse.up({button:'middle'});const start=performance.now();await p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwMotion==='false'&&d.rwRestore!=='pending'});
  assert.equal(await p.evaluate(()=>motion.length),90);log({map,task:'widePan',settle:performance.now()-start,intervals:await p.evaluate(()=>motion)});continue
 }
 let x=small?315:box.x+box.width/2,y=small?285:box.y+box.height/2;
 const field=p.getByPlaceholder('Add a map label');
 for(let n=0;n<(map==='Tiny'?10:1);n++){
  await p.mouse.move(3,3);await frames();
  const hover=await capture('pointermove',()=>p.mouse.move(x,y));
  const hint=await ui('hover').textContent();
  const card=await capture('pointerdown',()=>p.mouse.click(x,y));
  let actual=await ui('selected-id').textContent();const ok=await field.isVisible();
  log({map,id,actual,task:'pick',n,hover,card,hint,ok,match:actual===id,x,y});
  if(!ok||actual!==id)throw Error('unexpected target '+actual+' vs '+id);
  if(map==='Tiny'&&n<9)await ui('card-close').click();
 }
 const mem=async i=>{
 const rss=require('child_process').execFileSync('python3',['-c','import psutil;print(sum(p.memory_info().rss for p in psutil.Process('+process.pid+').children(recursive=True) if p.is_running() and "python" not in p.name()))'],{encoding:'utf8'});
 let heap;if(engine==='chromium'){const c=await p.context().newCDPSession(p);await c.send('HeapProfiler.collectGarbage');heap={...await c.send('Runtime.getHeapUsage'),...await c.send('Memory.getDOMCounters')};await c.detach()}
 log({map,task:'mem',i,rss:+rss,heap,history:await p.evaluate(()=>Mappo.edit.history())})};
 const count=keys.length===1?10:40;
 if(map==='Memory')await mem(0);
 for(let i=1;i<=count;i++){
  const label='Birch '+i;await field.fill(label);
  const r=await capture('keydown',()=>p.keyboard.press('Tab'));
  const got=await p.evaluate(id=>({name:Mappo.world.getEntity(id).payload.label,depth:Mappo.edit.history().undo}),id);
  assert(Number.isFinite(r.change));assert.equal(got.name,label);assert.equal(await ui('selected-id').textContent(),id);assert.equal(got.depth,Math.min(i,32));
  log({map,task:'label',i,...r});if(map==='Memory'&&i%32===0)await mem(i)
 }
 if(map==='Memory'){
  const s=await p.evaluate(()=>Mappo.world.exportArchive());await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},s);await ready();await mem('reopen');assert.equal(await p.evaluate(id=>Mappo.world.getEntity(id).payload.label,id),'Birch 160');continue
 }
 if(map==='Tiny'){
  for(let i=0;i<10;i++){
   let style=i%2?'Flat':'Hipped';const r=await capture('click',()=>p.getByRole('button',{name:style,exact:true}).click());
   assert.equal(await p.evaluate(id=>JSON.parse(Mappo.world.exportArchive()).canvas.objects.find(x=>x.targetId===id).settings.roof.profile,id),style.toLowerCase());log({map,task:'roof',i,...r})
  }
  const slider=ui('building-height-range');await slider.focus();
  for(let i=0;i<10;i++){
   const prev=await slider.inputValue(),r=await capture('keydown',()=>p.keyboard.press(i%2?'ArrowLeft':'ArrowRight'));
   assert.equal(+await slider.inputValue(),+prev+(i%2?-.5:.5));log({map,task:'slider',i,...r})
  }
 }
 for(let i=0;i<10;i++)for(let task of ['undo','redo']){
  let before=await p.evaluate(()=>Mappo.edit.history().undo);
  const r=await capture('click',()=>ui(task).click());
  assert.equal(await p.evaluate(()=>Mappo.edit.history().undo),before+(task==='undo'?-1:1));if(!small)assert.equal(await p.evaluate(id=>Mappo.world.getEntity(id).payload.label,id),'Birch '+(task==='undo'?count-1:count));
  assert.equal(await ui('selected-id').textContent(),id);assert.equal(await p.evaluate(()=>Mappo.edit.history().redo),task==='undo'?1:0);log({map,task,i,...r})
 }
 }catch(e){log({map,error:e.message.slice(0,225)});throw e}
 }
 assert.deepEqual(errors,[]);log({task:'done',errors})
 }finally{await br.close()}
})().catch(e=>{log({error:e.message.slice(0,280)});process.exitCode=1})
