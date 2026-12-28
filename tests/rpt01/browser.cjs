'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:860}});
  const errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.addInitScript(()=>{
   window.log=[];
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args);
     this.addEventListener('message',({data:d})=>{
      if(d.error)console.error(d.error);
      const c=d.result;
      if(!c?.summary?.buildings)return;
      window.last=c;
      log.push([...(c.settlementSettings?.values()??[])].map(({density,roads,commerce,wealth})=>[density,roads,commerce,wealth]));
     });
    }
   };
  });
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  await p.click('#nw-generation-studio');
  const studio=p.locator('#nw-studio'),el=id=>studio.locator('#earth-'+id);
  const fresh=await el('character-seed').inputValue();
  assert(/^\d+$/.test(fresh));
  const ready=async()=>{
   await studio.locator('#earth-use:enabled,#studio-feedback:visible,#earth-stats:text-is("Preview out of date")').first().waitFor({timeout:65000});
   assert(await el('use').isEnabled(),await el('message').textContent());
  };
  const load=async recipe=>{
   await el('file').setInputFiles({name:'world.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(recipe))});
   await ready();
  };
  const base=structuredClone(require('../rdensity01/world.json'));
  base.width=360;base.height=300;base.regionPlan.count=6;
  const saved={...base,formatVersion:32,characterBase:28,settlementCharacter:{seed:123,locked:true}};
  await load(saved);
  const position=await el('map').evaluate(c=>{
   const {x,y}=last.summary.regionPlan.centers[3],z=Math.min((c.width-64)/360,(c.height-64)/300);
   return {x:c.clientWidth/2+x*z*c.clientWidth/c.width,y:c.clientHeight/2-y*z*c.clientHeight/c.height};
  });
  await el('map').click({position});
  await el('local-summary').filter({hasText:'×'}).waitFor();
  console.log('Studio',await el('local-summary').textContent());
  await el('local-close').click();
  if(engine==='chromium'){
   assert(await p.evaluate(saved=>{
    const preview=Mappo.world.previewLandscape({text:JSON.stringify(saved)});
    const tags=d=>d.project.world.entities.filter(e=>['building','parcel'].includes(e.kind)).map(e=>e.payload.tags);
    return JSON.stringify(tags(JSON.parse(preview.archive)))===JSON.stringify(tags(JSON.parse(new TextDecoder().decode(last.bytes))));
   },saved));
  }
  await el('use').click();
  if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
  await studio.waitFor({state:'hidden'});
  const id=await p.evaluate(()=>{
   const api=Mappo.world,edit=Mappo.edit,read=()=>JSON.parse(api.exportArchive());
   const first=read(),all=first.project.world.entities;
   const house=all.find(e=>e.kind==='building'&&e.payload.tags[0]==='cottage'),plot=all.find(e=>e.kind==='parcel');
   const check=(v,msg)=>{if(!v)throw Error(msg)};
   const tags=id=>read().project.world.entities.find(e=>e.id===id).payload.tags.join(' ');
   const commit=(targetId,op)=>{
    const r=edit.preview({...op,targetId});
    check(r.effects.length===1&&r.effects[0].id===targetId,'scope');
    edit.apply(r.reviewId,[targetId]);
   };
   const initial=tags(house.id);
   const old=structuredClone(first);
   for(const e of old.project.world.entities)delete e.payload.tags;
   old.requiredDomains=old.requiredDomains.filter(d=>d!=='mappo.property-tags/1');
   api.importArchive({text:JSON.stringify(old),replace:true});
   check(!read().requiredDomains.includes('mappo.property-tags/1'),'untagged archive preserved');
   commit(plot.id,{operation:'property-use',use:'temple'});
   check(tags(plot.id).includes('religious'),'legacy opt in');
   edit.undo();check(!read().requiredDomains.includes('mappo.property-tags/1'),'undo legacy opt in');
   api.importArchive({text:JSON.stringify(first),replace:true});
   for(const [targetId,use] of [[house.id,'vacant'],[house.id,'bogus'],[all.find(e=>e.kind==='road').id,'cottage']]){
    let refused=false;
    try{edit.preview({operation:'property-use',targetId,use})}catch{refused=true}
    check(refused&&tags(house.id)===initial,'invalid edit');
   }
   commit(house.id,{operation:'property-use',use:'smith'});
   const smith=tags(house.id);check(smith.includes('metalworking'),'use');
   edit.undo();check(tags(house.id)===initial,'undo');edit.redo();check(tags(house.id)===smith,'redo');
   commit(house.id,{operation:'building-label',label:'Palace'});
   check(tags(house.id)===smith,'rename');
   commit(plot.id,{operation:'property-use',use:'temple'});
   check(tags(house.id)===smith&&tags(plot.id).includes('religious'),'independent');
   const text=api.exportArchive();api.importArchive({text,replace:true});
   check(tags(house.id)===smith&&tags(plot.id).includes('religious'),'roundtrip');
   for(const mutate of [(d,t)=>t.push('forged'),(d,t)=>t.push(t[0]),d=>d.requiredDomains.pop()]){
    const d=read();mutate(d,d.project.world.entities.find(e=>e.id===house.id).payload.tags);
    let refused=false;try{api.importArchive({text:JSON.stringify(d),replace:true})}catch{refused=true}
    check(refused&&tags(house.id)===smith,'invalid archive');
   }
   const d=read(),t=house.geometry.transform,ring=house.geometry.polygons[0].outer;
   const q=ring.reduce((p,v)=>({x:p.x+v.x/ring.length,y:p.y+v.y/ring.length}),{x:0,y:0});
   const a=t.rotation;
   d.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:t.x+q.x*Math.cos(a)-q.y*Math.sin(a),y:t.y+q.y*Math.cos(a)+q.x*Math.sin(a),zoom:12}}};
   api.importArchive({text:JSON.stringify(d),replace:true});
   return house.id;
  });
  console.log('PASS use, rename, independent parcel, history, save/load, invalid tags and missing domain');
  const map=p.locator('#nw-map');
  await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwMotion==='false');
  await map.click();
  const use=p.locator('#nw-property-use');
  await use.waitFor({timeout:5000});
  assert.equal(await use.inputValue(),'smith');
  await use.selectOption('bakery');
  await p.waitForFunction(id=>JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.id===id).payload.tags[0]==='bakery',id);
  assert.match(await p.locator('#nw-property-tags').textContent(),/commercial/);
  for(const [width,height] of [[1920,1080],[3440,1440],[1280,720]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert(await use.evaluate(e=>{
    const r=e.getBoundingClientRect();
    return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;
   }),String(width));
  }
  await use.focus();await p.keyboard.press('Home');await p.keyboard.press('Enter');
  assert.equal(await use.inputValue(),'bakery');
  console.log('PASS legacy opt-in, invalid use, laptop, desktop and ultrawide');
  assert.deepEqual(errors,[]);
  console.log('PASS property card',engine,b.version());
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
