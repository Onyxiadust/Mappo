// Count clean captures on the verified file. Pixel reads are excluded from timing trials.
'use strict';
const assert=require('node:assert/strict'),pw=require('playwright'),{pathToFileURL}=require('node:url');
const [file,engine,side]=process.argv.slice(2);
const pin=side==='A'?require('../rviv02/reference.json').sha256:require('./reference.json').sha256;
assert.equal(require('../rco01/common.cjs').opened(file).sha256,pin);
(async()=>{
 const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await br.newPage({offline:true,deviceScaleFactor:side==='matrix'?1.25:1,viewport:{width:1440,height:900}});
  const errors=[];p.on('crash',()=>errors.push('crash'));p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
   window.trace={captures:0,restore:0};
   proto.drawImage=function(source,...args){
    const map=document.querySelector('#nw-map');
    if(map&&source===map&&this.canvas.width===map.width&&this.canvas.height===map.height){
     // A nested camera pass can take a same-size copy as well. Only a
     // direct call in presentEditor captures the clean editor surface.
     const frames=new Error().stack.split('\n').filter(line=>line.trim()!=='Error');
     if(!frames[1]?.includes('presentEditor')){
      if(frames.some(line=>line.includes('presentEditor')))trace.camera=(trace.camera||0)+1;
      return draw.call(this,source,...args);
     }
     trace.captures++;window.clean=this.canvas;
    }
    if(source===window.clean&&this.canvas===map)trace.restore++;
    return draw.call(this,source,...args);
   };
  });
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  await p.evaluate(()=>{Mappo.world.generate({preset:'small',seed:42,name:'Audit',replace:true})});
  await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
  const ui=id=>p.locator('#nw-'+id);
  const sample=async action=>{
   const r=await p.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const map=document.querySelector('#nw-map');
    async function hash(c){
     const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d))).map(v=>v.toString(16).padStart(2,'0')).join('');
    }
    const data={...trace,zoom:parseFloat(document.querySelector("#nw-zoom").textContent),bytes:clean.width*clean.height*4,clean:await hash(clean),frame:await hash(map),history:Mappo.edit.history()};
    window.trace={captures:0,restore:0};return data;
   });
   console.log(JSON.stringify({engine,side,pin,action,...r}));return r;
  };
  await sample('initial');
  await p.mouse.click(315,285);
  const field=p.getByPlaceholder('Add a map label');await field.waitFor();
  const prior=await sample('selection');
  const edit=async t=>{await field.fill(t);await p.keyboard.press('Tab')};
  await edit('Birch 1');const after=await sample('label');
  for(const task of ['undo','redo']){
   await ui(task).click();const r=await sample(task);
   assert.equal(r.clean,prior.clean);assert.equal(r.frame,(task==='undo'?prior:after).frame);
   assert.equal(r.captures,side==='A'?1:0);
  }
  if(side==='matrix'){
   const change=(name,value)=>ui(name).evaluate((el,value)=>{
    if(typeof value==='boolean')el.checked=value;else el.value=value;
    el.dispatchEvent(new Event('change',{bubbles:true}));
   },value);
   async function fresh(name,expected){
    const warm=await sample(name);
    if(expected!==undefined)assert.equal(warm.captures,expected,name);
    await change('display-mode','physical');await change('display-mode','artistic');
    const cold=await sample(name+' fresh');
    assert(cold.captures>=1,name+' requires a fresh paint');
    assert.equal(cold.zoom,warm.zoom,name+' pose');
    assert.deepEqual(cold.history,warm.history);
    assert.equal(cold.frame,warm.frame,name);assert.equal(cold.clean,warm.clean,name+' background');
   }
   const command=q=>p.evaluate(q=>{
    const e=Mappo.edit,r=e.preview(q,e.vertexReference());e.apply(r.reviewId,r.effects.map(x=>x.id));
   },q);
   const ids=await p.evaluate(()=>Mappo.world.getEntities('building').map(e=>e.id));
   for(const [i,targetId] of ids.entries())await command({operation:'building-label',targetId,label:'South Market Street '+(i+2)});
   await command({operation:'building-label',targetId:ids[0],label:'South Market Street 11'});
   await sample('crowded');
   await ui('undo').click();await fresh('leaders and selection',0);
   await change('building-labels',false);await sample('hidden');
   await ui('redo').click();await fresh('hidden signs',0);
   await change('building-labels',true);
   await change('light-angle','120');await change('roof-shadows',false);await sample('lighting');
   await ui('undo').click();await fresh('changed light',0);
   await change('roof-shadows',true);
   await change('roof-detail',false);await sample('roofs hidden');
   await ui('redo').click();await fresh('roof visibility',0);
   await change('roof-detail',true);
   await command({operation:'building-label',targetId:ids[0],label:'Dairy Farm'});
   await sample('new role');await ui('undo').click();await fresh('scenery change',1);
   await command({operation:'building-height',targetId:ids[0],height:17});
   await sample('height');await ui('undo').click();await fresh('physical height',1);
   await p.getByRole('button',{name:'Hipped',exact:true}).click();
   await sample('roof');await ui('undo').click();await fresh('roof edit',1);
   await command({operation:'building-label',targetId:ids[0],label:'South Market Street 77'});
   await sample('before loss');
   await ui('map').evaluate(c=>{c.dispatchEvent(new Event('contextlost'));c.dispatchEvent(new Event('contextrestored'))});
   await ui('undo').click();await fresh('context loss notification',1);
   await change('layer-road',false);await sample('filtered');
   await ui('redo').click();await fresh('hidden roads',1);
   await change('layer-road',true);
   await p.setViewportSize({width:1321,height:853});await sample('resized');
   await ui('undo').click();await fresh('resized undo',0);
   const point=await ui('map').evaluate(el=>{
    const r=el.getBoundingClientRect();
    for(let x=.2;x<.9;x+=.15)for(let y=.35;y<.85;y+=.15){
     const a=Math.floor(r.x+x*r.width),b=Math.floor(r.y+y*r.height);
     if(document.elementFromPoint(a,b)===el)return [a,b];
    }
   });
   const start=parseFloat(await ui('zoom').textContent());
   await p.mouse.move(...point);await p.mouse.wheel(0,-145);
   await p.waitForFunction(z=>parseFloat(document.querySelector('#nw-zoom').textContent)>z,start);
   await p.waitForTimeout(550);await p.mouse.move(5,5);
   await p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwMotion==='false'&&d.rwRestore!=='pending'});
   assert((await sample('zoomed')).zoom>start);
   await ui('redo').click();await fresh('zoomed redo',1);
   await ui('undo').click();await fresh('zoomed settled undo',0);
   await p.setViewportSize({width:1322,height:854});
   await sample('resized both edges');
   await ui('redo').click();await fresh('right edge redo',0);
   // Replace the world while the old renderer still has motion work queued.
   const doc=structuredClone(require('../rrs/fixtures/Fernford-RDA-20.mappo.json'));
   doc.workspace={schemaVersion:2,view:{camera:{x:0.125,y:-0.375,zoom:14.375},fitOnLoad:false}};
   await p.evaluate(text=>{
    const w=Mappo.world;
    w.generate({preset:'small',seed:44,name:'Transient',replace:true});
    w.importArchive({text,replace:true});
   },JSON.stringify(doc));
   await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
   assert.equal(await p.evaluate(()=>Mappo.world.getSnapshot().project.world.id),doc.project.world.id);
   await fresh('replacement and fractional camera');
   const targetId=doc.project.world.entities.find(e=>e.kind==='building'&&!e.payload.label).id;
   await command({operation:'building-label',targetId,label:'Birch 1'});
   await sample('terrain');await ui('undo').click();await fresh('terrain shadows and fractional camera',0);
   console.log('PASS',engine,'matrix');
  }
  assert.deepEqual(errors,[]);
 }finally{await br.close()}
})();
