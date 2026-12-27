const pw=require('playwright'),{pathToFileURL}=require('url');
const url=pathToFileURL(process.env.APP).href;
const engine=process.argv[2]||'chromium';
async function boot(f,w=1440,h=900){
 const b=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await b.newPage({viewport:{width:w,height:h},offline:true,acceptDownloads:true});
 p.setDefaultTimeout(50000);
 const errors=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url())});
 p.on('crash',()=>errors.push('Crash'));p.on('pageerror',e=>errors.push(e.message));
 const start=Date.now();
 await p.goto(url);await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true'&&!document.querySelector('#nw-startup'));
 const ready=Date.now()-start;
 const ui=id=>p.locator('#nw-'+id);
 console.log(JSON.stringify({engine,version:b.version(),ready}));
 try{await f({p,ui,engine,errors})}finally{console.log(JSON.stringify({errors}))}
 }finally{await b.close()}
}
module.exports=boot
