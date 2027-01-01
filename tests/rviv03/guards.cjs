// Isolate the actual emitted cache gate. Substitute only its boundary
// collaborators to count paints without a browser or native work meter.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {opened,sha}=require('../rco01/common.cjs'),pin=require('./reference.json');
const build=opened(process.argv[2]);assert.equal(build.sha256,pin.sha256);
const src=fs.readFileSync(path.join(__dirname,'../../src/consolidation/editor/redraw/present.js'));
assert.equal(sha(src),pin.present);
const code=src.toString().split('export function presentEditor')[1].trimEnd();
assert(build.bytes.toString().includes('function presentEditor'+code));
function scenario(key){
 const before={plan:{areas:[]},document:{project:{}}},after={plan:{areas:[]},document:{project:{}}};
 const scene={worldId:'w',plan:before.plan,project:before.document.project,revision:1};
 const view={camera:{x:1,y:2,zoom:14.375},width:960,height:640,dpr:1.25,mode:'artistic',architecture:{roofShadows:true}};
 const next={...scene,plan:after.plan,project:after.document.project,revision:2};
 const options={yardUI:{hasDraft:()=>false,busy:()=>false,model:()=>null},selected:[],lighting:{angle:30}};
 const canvas={width:1200,height:800,dataset:{}};
 const ctx={canvas,save(){},restore(){},fillRect(){},drawImage(){},resetTransform(){}};
 const back={drawImage(){}};
 let paints=0,feedback=0;
 const commitReview={},host={view:()=>after};
 const env={canvas,host,commitReview,nwAtlases:new WeakMap(),countryCoverage:1,vergeDensity:1,rel10dContours:true,
  nwRenderBuffer:()=>({getContext:()=>back}),nwRenderPresentation:()=>feedback++,
  nwDrawWorldContours(){},nwTravelPresentation:()=>paints++,review:null};
 const draw=new Function(...Object.keys(env),'let stillArt=null;return function presentEditor'+code)(...Object.values(env));
 if(key==='cameraRestore')options.restoring=true;
 draw(ctx,{scene,view},options,false);
 options.restoring=false;
 assert.equal(paints,1);
 commitReview.rename={before,after};
 const cases={
  unchanged(){},cameraRestore(){},selection(){options.selected=['house']},hover(){options.hover='house'},
  scene(){commitReview.rename=null},project(){next.project={}},world(){next.worldId='x'},revision(){next.revision++},
  layers(){next.plan={areas:[]}},palette(){next.palette={}},appearance(){next.appearance={}},scatter(){next.scatter={}},
  matching(){next.matching={}},artwork(){next.artwork={}},draft(){next.draft=true},roofDraft(){options.roofDraft={}},
  mountain(){options.mountainDraft={}},yard(){options.yardUI.hasDraft=()=>true},motion(){options.motion=true},
  zoom(){view.camera.zoom+=.001},pan(){view.camera.y+=.01},resize(){view.width++},backing(){canvas.width++},
  dpr(){view.dpr=1.5},shadow(){view.architecture.roofShadows=false},roof(){view.architecture.roofProfile='flat'},
  lighting(){options.lighting.angle++},terrain(){options.terrainMode='elevation'},detail(){view.waterDetail=true},
  quality(){view.quality='low'},mode(){view.mode='physical'},lost(){ctx.isContextLost=()=>true},
  lostBack(){back.isContextLost=()=>true},oversize(){canvas.width=20000},stale(){host.view=()=>before},
  selectedTerrain(){next.plan.areas.push({kind:'terrainBand',generatedTerrain:true,id:1},{kind:'terrainBand'});options.selected=[1]}
 };
 if(!key)return Object.keys(cases);
 cases[key]();draw(ctx,{scene:next,view},options,false);
 assert.equal(paints,['unchanged','selection','hover'].includes(key)?1:2,key);
 if(key==='selection'||key==='hover')assert.equal(feedback,1);
 console.log(JSON.stringify({key,repaint:paints-1,feedback}));
}
for(const key of scenario())scenario(key);
// Check the narrow accepted-endpoint test directly, including mixed changes
// that a legitimate single-building label transaction could never contain.
const file='src/consolidation/elevation/editor/mount.js';
const owner=fs.readFileSync(path.join(__dirname,'../..',file));
assert.equal(sha(owner),pin.nativeOwners[file]);
const s=owner.toString(),start=s.indexOf('  function sameExcept('),end=s.indexOf('  try{\n   const before=host.view(),result=host[direction]();',start);
assert(start>0&&end>start);
const part=s.slice(start,end).trim();
assert(build.bytes.toString().includes(part));
const eligible=new Function('selectionCard',part+'\nreturn labelOnly;')({sameLabelScenery:(a,b,id)=>id==='one'});
const entity={id:'one',kind:'building',payload:{height:9},geometry:{}},other={...entity,id:'two'};
const world={entities:[entity,other],relations:[],allocation:{}};
const view=(revision,w,session=1)=>({revision,session,document:{project:{world:w}}});
const initial=view(1,world),named={...entity,payload:{...entity.payload,label:'Birch'}};
const changed={...world,entities:[named,other]};
assert(eligible(initial,view(2,changed)));
assert(eligible(view(2,changed),view(3,world)));
for(const next of [
 view(2,world),view(2,changed,2),view(3,changed),view(2,{...changed,relations:[]}),
 view(2,{...changed,allocation:{}}),view(2,{...changed,entities:[named]}),
 view(2,{...changed,entities:[other,named]}),view(2,{...changed,entities:[named,{...other}]}),
 ...[{geometry:{}},{id:'other'},{kind:'road'},{payload:{height:10,label:'Birch'}},
     {payload:{label:'Birch'}},{payload:{...named.payload,extra:1}}].map(delta=>
  view(2,{...changed,entities:[{...named,...delta},other]}))
])assert.equal(eligible(initial,next),false);
console.log('PASS isolated label, mixed endpoints, altered geometry, payload, session, revision and identity');
