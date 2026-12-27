// Observe committed yard models in the exact offline editor. No clocks here.
// The RVIV-14 side forces a full survey on every number undo and redo.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [reference,candidate,engine]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const fixture='Westmarch-RV5-06.mappo.json';
const bytes=fs.readFileSync(require('node:path').join(__dirname,'../rrs/fixtures',fixture));
assert.equal(sha(bytes),require('./fixtures.json')[fixture]);
const doc=JSON.parse(bytes);
// This U-shaped home has laundry, and its name can change that into a cart.
// Aim below its central notch to avoid clicking the underlying parcel.
const id='e:5d200337dab43fa7151b9c5fb22d2037:1008';
const a=doc.project.world.entities.find(e=>e.id===id).geometry.transform;
doc.workspace={schemaVersion:2,view:{camera:{x:a.x-Math.sin(a.rotation)*1.5,y:a.y+Math.cos(a.rotation)*1.5,zoom:14},fitOnLoad:false}};
async function run(br,file,side){
 const pin=side==='A'?require('../rviv14/reference.json'):require('./reference.json');
 assert.equal(sha(fs.readFileSync(file)),pin.sha256);
 const p=await br.newPage({offline:true,viewport:{width:1280,height:800}});
 try{
  const errors=[],rows=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  p.setDefaultTimeout(55000);
  await p.addInitScript(()=>{
   const put=WeakMap.prototype.set;
   window.observed={models:0,counts:0};
   WeakMap.prototype.set=function(key,value){
    const result=put.call(this,key,value);
    if(value?.lots instanceof Map&&Array.isArray(value.items)&&value.project?.world){
     observed.items=value.items;observed.models++;
    }
    if(typeof value==='number'&&key?.document?.project&&key.plan&&key.revision!=null){
     observed.count=value;observed.counts++;
    }
    return result;
   };
  });
  const ui=k=>p.locator('#nw-'+k);
  const settle=async()=>{
   await p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwOverview==='true'&&d.rwPrimed==='true'&&d.rwMotion==='false'});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  const open=async text=>{await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},text);await settle()};
  await open(JSON.stringify(doc));
  const box=await ui('map').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await p.mouse.click(x,y);
  const field=p.getByPlaceholder('Add a map label');
  await field.waitFor();assert.equal(await ui('selected-id').textContent(),id);
  let prior=0;
  async function capture(action,name){
   await settle();
   const state=await p.evaluate(async ({id,action})=>{
    const el=document.querySelector('#nw-map'),rgba=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
    const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(v=>v.toString(16).padStart(2,'0')).join('');
    const hash=o=>digest(new TextEncoder().encode(JSON.stringify(o)));
    const items=observed.items,layer=document.querySelector('#nw-layer-eye-decor').closest('.layer-row').querySelector('small').textContent;
    const save=JSON.parse(Mappo.world.exportArchive());
    const [pixels,art,project,canvas]=await Promise.all([digest(rgba),hash(items),hash(save.project),hash(save.canvas)]);
    let reload=null;
    if(action==='trade')window.savedItems=JSON.parse(JSON.stringify(items));
    if(action==='replace'){
     const current=JSON.parse(JSON.stringify(items));
     const stats={changed:0,fields:{},max:0,other:0,example:null};
     function compare(a,b,key){
      if(a===b)return;
      if(a&&b&&typeof a==='object'&&typeof b==='object'){
       for(const k of new Set([...Object.keys(a),...Object.keys(b)]))compare(a[k],b[k],key+'.'+k);
       return;
      }
      stats.fields[key]=(stats.fields[key]||0)+1;
      stats.example??={a,b,key};
      if(typeof a==='number'&&typeof b==='number')stats.max=Math.max(stats.max,Math.abs(a-b));
      else stats.other++;
     }
     current.forEach((v,i)=>{const old=savedItems[i];if(JSON.stringify(old)!==JSON.stringify(v))stats.changed++;compare(old,v,'item')});
     reload=stats;
    }
    return {pixels,art,project,canvas,reload,label:Mappo.world.getEntity(id).payload.label??'',history:Mappo.edit.history(),
     layer:+layer.replace(/\D/g,''),size:items.length,cart:items.filter(i=>i.r.kind==='cart').length,
     laundry:items.filter(i=>i.r.kind==='laundry').length,models:observed.models,counts:observed.counts,count:observed.count};
   },{id,action});
   const {models,counts,count,...data}=state;
   const built=models-prior;prior=models;
   console.log(JSON.stringify({engine,side,action,built,counts,count,...data}));
   assert.equal(data.label,name);assert.equal(data.layer,data.size);assert.equal(data.size,1602);
   assert.equal(data.cart,name==='Blacksmith'?16:15);assert.equal(data.laundry,name==='Blacksmith'?18:19);
   if(side==='B')assert.equal(count,data.size);
   if(action==='undo number'||action==='redo number'){
    if(side==='B')assert.equal(built,0);else assert(built>0);
   }
   if(action==='feedback')assert.equal(built,0);
   if(['trade','undo trade','redo trade','replace'].includes(action))assert(built>0);
   if(action!=='replace')assert.equal(await ui('selected-id').textContent(),id);
   rows.push({action,...data});
  }
  async function edit(label){await field.fill(label);await p.keyboard.press('Tab')}
  await capture('initial','');
  await edit('Birch 39');await capture('first','Birch 39');
  await edit('Birch 40');await capture('number','Birch 40');
  await ui('undo').click();await capture('undo number','Birch 39');
  await ui('redo').click();await capture('redo number','Birch 40');
  await p.mouse.move(x+2,y+1);await capture('feedback','Birch 40');
  await edit('Blacksmith');await capture('trade','Blacksmith');
  const saved=await p.evaluate(()=>Mappo.world.exportArchive());
  await ui('undo').click();await capture('undo trade','Birch 40');
  await ui('redo').click();await capture('redo trade','Blacksmith');
  await ui('undo').click();await edit('Birch 41');await capture('branch','Birch 41');
  assert.equal(rows.at(-1).history.redo,0);
  await open(saved);await capture('replace','Blacksmith');
  assert.equal(rows.at(-1).history.undo,0);assert.equal(rows.at(-1).history.redo,0);
  assert.equal(new Set(rows.map(r=>r.canvas)).size,1);
  // Reopening is a new session. Compare every record in that session
  // against its own reference reopen and record any serialization deltas.
  assert.equal(rows.at(-1).project,rows.find(r=>r.action==='trade').project);
  const groups=rows.map(r=>r.action==='replace'?null:r.label==='Blacksmith');
  for(const trade of [true,false])assert.equal(new Set(rows.filter((r,i)=>groups[i]===trade).map(r=>r.art)).size,1);
  assert.notEqual(rows[0].art,rows.at(-1).art);
  assert.deepEqual(errors,[]);return rows;
 }finally{await p.close()}
}
(async()=>{
 const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
  const baseline=await run(br,reference,'A'),next=await run(br,candidate,'B');
  assert.deepEqual(next,baseline);
  console.log('PASS',engine,next.length,'states, RGBA, ordered yard items, layer total, exported project, canvas and history');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
