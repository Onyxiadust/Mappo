'use strict';
// Call the emitted editor function with counted paint collaborators. Each
// case starts with an accepted map, a draft, then an attempted restoration.
const fs=require('node:fs'),assert=require('node:assert/strict'),{opened,sha}=require('../rco01/common.cjs');
const build=opened(process.argv[2]),pin=require('./reference.json');
assert.equal(build.sha256,pin.sha256);
const text=fs.readFileSync(__dirname+'/../../src/consolidation/editor/redraw/present.js');
assert.equal(sha(text),pin.present);
const fn='function presentEditor'+text.toString().split('export function presentEditor')[1].trimEnd();
assert(build.bytes.toString().includes(fn));
function run(name){
 let draws=0,restores=0,alloc=0,captures=0;
 const project={},plan={areas:[]},accepted={revision:4,plan,document:{project}},host={view:()=>accepted};
 const scene={plan,project,revision:4,worldId:'world'},draft={...scene,draft:true,plan:{areas:[]}};
 const view={width:800,height:600,dpr:1,camera:{x:5,y:4,zoom:10},mode:'artistic',architecture:{roofDetail:true}};
 const options={selected:[],allowPreview:true,lighting:{angle:30},yardUI:{hasDraft:()=>false,busy:()=>false,model:()=>null}};
 const canvas={width:800,height:600,dataset:{}},ctx={canvas,save(){},restore(){},resetTransform(){},drawImage(){restores++},fillRect(){}};
 const back={drawImage(){captures++},clearRect(){}};
 const env={host,canvas,el:()=>({checked:true}),nwAtlases:new WeakMap(),commitReview:{},review:null,
  countryCoverage:1,vergeDensity:1,rel10dContours:true,nwRenderBuffer:()=>{alloc++;return {getContext:()=>back}},
  nwTravelPresentation:()=>draws++,nwDrawWorldContours(){},nwRenderPresentation(){}};
 const edit=new Function(...Object.keys(env),'let stillArt=null;'+fn+';return {draw:presentEditor,active:()=>stillArt}')(...Object.values(env));
 const draw=(s,o={})=>edit.draw(ctx,{scene:s,view},{...options,...o},false);
 draw(scene);
 const first=edit.active();
 for(let i=0;i<4;i++){
  draw(draft,{temporary:true,allowPreview:false});
  assert.equal(edit.active(),null);assert.equal(edit.draw.parked.image,first);
  assert.equal(alloc,1);assert.equal(captures,1);
 }
 let end=scene;
 const cases={
  cancel(){},selection(){options.selected=['road']},hover(){options.hover='road'},
  revision(){end={...scene,revision:5}},world(){end={...scene,worldId:'new'}},plan(){end={...scene,plan:{areas:[]}}},
  host(){host.view=()=>({...accepted})},palette(){end={...scene,palette:{}}},project(){end={...scene,project:{}}},
  appearance(){end={...scene,appearance:{}}},matching(){end={...scene,matching:{}}},scatter(){end={...scene,scatter:{}}},
  lost(){ctx.isContextLost=()=>true},surface(){back.isContextLost=()=>true},motion(){options.motion=true},
  zoom(){view.camera.zoom+=.01},camera(){view.camera.x++},dpr(){view.dpr=2},width(){view.width++},
  resize(){canvas.width++},mode(){view.mode='physical'},quality(){view.quality='low'},roads(){view.roadDetail=true},
  water(){view.waterDetail=true},terrain(){options.terrainMode='elevation'},architecture(){view.architecture.roofDetail=false},
  light(){options.lighting.angle++},adaptive(){options.allowPreview=false},draft(){options.roofDraft={}},
  overlay(){options.marquee={}},live(){options.live={}},yard(){options.yardUI.hasDraft=()=>true},
  size(){canvas.height=20000},toggle(){view.camera.x++;draw(draft,{temporary:true});view.camera.x--;assert(!edit.draw.parked)}
 };
 if(!name)return Object.keys(cases);
 cases[name]();draw(end);
 assert(!edit.draw.parked);
 const reuse=['cancel','selection','hover'].includes(name);
 assert.equal(restores,Number(reuse),name);
 if(reuse){assert.equal(draws,5);assert.equal(alloc,1);assert.equal(edit.active(),first)}
 else assert(draws>=6,name);
 console.log('PASS',name);
}
for(const key of run())run(key);
