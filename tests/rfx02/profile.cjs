// Observe unmodified offline HTML. Distinguish the visible field from the public API.
const boot=require('./start.cjs'),assert=require('node:assert/strict'),fs=require('fs');
const pin=require('./reference.json').sha256;
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(process.env.APP)).digest('hex'),pin);
const print=o=>console.log(JSON.stringify(o));
const mode=process.argv[3],count=Number(process.argv[4]||12);
boot(async({p,ui,engine,errors})=>{
 const cdp=mode==='cpu'?await p.context().newCDPSession(p):null;
 await p.evaluate(()=>{Mappo.world.generate({name:'UItest',preset:'small',seed:42,replace:true})});
 await p.mouse.click(315,285);await ui('building-height-range').waitFor();
 const name=p.getByPlaceholder('Add a map label');
 await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true',null,{timeout:100000});
 if(mode==='paints')await p.evaluate(()=>{
  const c=document.getElementById('nw-map').getContext('2d');
  const native=c.setTransform;
  c.setTransform=function(...args){
   if(window.tracking){
    const stack=new Error().stack;
    if(stack.includes('paintScene'))window.tracking.push([performance.now()-window.started,stack.replaceAll(/file:\/\/[^\s]+?\.html/g,'editor').split('\n').slice(0,18)])
   }
   return Reflect.apply(native,this,args)
  };
 });
 if(cdp){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:600});await cdp.send('Profiler.start')}
 for(let i=1;i<=count;i++){
  const value=mode==='plain'?
   ['Alder','Bracken','Cedar','Dawn','Elm','Fern','Glen','Holly'][i%8]+' '+['Place','Row','Lodge','House','Crossing'][Math.floor((i-1)/8)]:
   'Market '+i;
  await name.fill(value);
  await p.evaluate(()=>{
   window.rename=new Promise(resolve=>window.addEventListener('keydown',()=>{
    const t=window.started=performance.now();window.tracking=[];
    let change,bubble;
    const onChange=()=>change=performance.now()-t;
    window.addEventListener('change',onChange,{capture:true,once:true});
    window.addEventListener('change',()=>bubble=performance.now()-t,{once:true});
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
     const frames=window.tracking;window.tracking=null;
     resolve({elapsed:performance.now()-t,change,bubble,frames});
    }));
   },{once:true,capture:true}))
  });
  await p.keyboard.press('Tab');
  const row=await p.evaluate(async()=>{
   const observed=await window.rename;
   const label=Mappo.world.getSnapshot().project.world.entities.find(e=>e.kind==='building').payload.label;
   return {...observed,label,undo:Mappo.edit.history().undo}
  });
  assert.equal(row.label,value);assert.equal(row.undo,Math.min(32,i));print({i,...row});
 }
 if(cdp){
  const {profile}=await cdp.send('Profiler.stop');
  for(const n of profile.nodes)if(n.callFrame.url.startsWith('file:'))n.callFrame.url='MappoStudio-RFX-02.html';
  fs.writeFileSync('rename.cpuprofile',JSON.stringify(profile));
 }
 await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true',null,{timeout:90000});
 assert.deepEqual(errors,[]);print({passed:true,engine,count,mode,pin})
}).catch(e=>{console.error(e);process.exitCode=1});
