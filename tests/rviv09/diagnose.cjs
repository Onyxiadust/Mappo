const {launch,page,pin,assert}=require('./common.cjs');
const [file,side,engine]=process.argv.slice(2);
(async()=>{
 const digest=pin(file,side),br=await launch(engine);
 try{
  const p=await page(br,file,{width:1280,height:800},true);
  const setup=await p.evaluate(()=>({zoom:el('zoom').textContent,t:performance.now(),state:{...el('map').dataset},events:events.slice()}));
  console.log(JSON.stringify({digest,side,engine,...setup}));
  const b=await p.locator('#nw-zoom-in').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);
  await p.waitForFunction(prev=>el('zoom').textContent!==prev&&sharp(),setup.zoom);
  await p.waitForFunction(()=>el('map').dataset.rwReady==='true');
  console.log(JSON.stringify(await p.evaluate(i=>events.slice(i),setup.events.length)));p.check();
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
