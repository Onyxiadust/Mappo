// A detached, offline experiment. Do not count a repeated identical frame
// as a placement. Seed and draw using the pinned editor's own functions.
'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const [file,side,engine,n='10',...maps]=process.argv.slice(2);
const input=opened(file),pin=input.sha256;
assert.equal(pin,require(side==='A'?'../rviv05/reference.json':'./reference.json').sha256);
const {prefix,suffix}=select(input).cuts;
const code=prefix+'return {nwCreateEditorHost,nwFitCamera,nwComposePresentation,nwCreatePresentation,drawParcelYards,nwScatterPresentation,styledDecoration,nwEmptyCanvas,yardModel};'+suffix;
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 for(const map of maps.length?maps:['Small','Aurelis','Crownreach']){
  const page=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  const text=map==='Small'?JSON.stringify(require('../rviv05/cases.json').Small.doc):fs.readFileSync(__dirname+(map==='Aurelis'?'/../rviv05/Aurelis.mappo.json':'/Crownreach.json'),'utf8');
  const result=await page.evaluate(async({text,code,n,map})=>{
   const a=new Function(code)();
   let k=0;
   const h=a.nwCreateEditorHost({now:()=> '2026-12-25T12:00:00.000Z',entropy:()=>(++k).toString(16).padStart(32,'0')});
   h.open(new TextEncoder().encode(text));
   const v=h.view(),{document:d,plan}=v,base=d.canvas??a.nwEmptyCanvas();
   const width=map==='Small'?1440:1280,height=map==='Small'?817:717;
   const camera=a.nwFitCamera(plan.bounds,width,height);
   const scene=a.nwCreatePresentation().scene({worldId:d.project.world.id,entities:d.project.world.entities,revision:v.revision,project:d.project,plan,appearance:base,scatter:d.scatter??null});
   const {view}=a.nwComposePresentation(scene,{width,height,camera});
   const canvas=()=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c.getContext('2d')};
   const work=canvas(),copy=canvas();
   const read=c=>c.getImageData(0,0,width,height).data;
   const start=performance.now.bind(performance);
   const rows=[];
   let last=null,appearance=base;
   for(let i=-1;i<n;i++){
    if(i>=0)appearance={...appearance,decorations:[...appearance.decorations??[],{...a.styledDecoration('bench',i*5,0,0,0),independent:true}]};
    const s=start(),instances=a.nwScatterPresentation(d.scatter??null,d.project,d.palette??null,appearance.decorations).instances;
    const t=start(),data=a.yardModel(plan,d.project,d.scatter??null,instances,appearance),u=start();
    const draw=()=>{work.fillStyle='#c8bd9c';work.fillRect(0,0,width,height);a.drawParcelYards(work,plan,d.project,d.scatter??null,instances,view,appearance)};
    const begin=start();draw();const end=start();
    const bytes=read(work);const flushed=start();
    // Include the exact opaque background to avoid transparent compositing
    // differences. Only identical dependencies may reuse this test surface.
    copy.drawImage(work.canvas,0,0);work.clearRect(0,0,width,height);
    const restore=start();work.drawImage(copy.canvas,0,0);const copied=start();
    const same=read(work);
    let delta=0;
    for(let j=0;j<bytes.length;j++){
     if(bytes[j]!==same[j])throw Error('retained pixels differ');
     if(last&&last[j]!==bytes[j])delta++;
    }
    if(last===bytes)throw Error('shared pixels');
    const again=a.yardModel(plan,d.project,d.scatter??null,instances,appearance);
    if(data!==again)throw Error('expected identical survey');
    rows.push({i,items:data.items.length,scatter:t-s,model:u-t,paint:end-begin,flush:flushed-end,restore:copied-restore,allocation:bytes.length,delta});
    last=bytes;
   }
   return rows;
  },{text,code,n:+n,map});
  console.log(JSON.stringify({pin,engine,map,side,result,pass:true}));await page.close();
 }
 }finally{await b.close()}
})();
