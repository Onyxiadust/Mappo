// Exercise exact emitted helpers with bounded fake surfaces. Browser tests
// separately compare the final composited images pixel for pixel.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {opened,sha}=require('../rco01/common.cjs'),ref=require('./reference.json'),build=opened(process.argv[2]);
assert.equal(build.sha256,ref.sha256);
const text=build.bytes.toString();
function helper(file,name){
 const source=fs.readFileSync(path.resolve(__dirname,'../../src/consolidation/camera/'+file+'.js'),'utf8');
 const body=source.slice(source.indexOf('export function '+name)+7).split('\n}')[0]+'\n}';
 assert(body.startsWith('function '+name)&&text.includes(body),name);
 return body;
}
const compare=helper('camera/atlas','nwAtlasRoofChanges'),base=helper('terrain/base','nwStillBase');
function test(which){
 const buffers=new WeakMap();
 const make=new Function('nwStillBases','nwCliffStores','countryCoverage','nwRenderBuffer',
  compare+'\n'+base+'\nreturn nwStillBase;');
 let lost=false,allocated=0;
 const fn=make(buffers,new WeakMap(),75,doc=>{
  assert.equal(doc,'doc');allocated++;
  return {getContext:()=>({drawImage(){},isContextLost:()=>lost})};
 });
 const owner={canvas:{ownerDocument:'doc'}};
 const row=id=>({targetId:id,settings:{roof:{profile:'flat',visualHeightMetres:3}}});
 const before={plan:{areas:['one','two'].map(id=>({id,kind:'building',polygons:[{outer:[{x:1,y:2}]}]}))},revision:1,project:{},entities:[],worldId:'a',appearance:{objects:[row('one'),row('two')],defaults:{},regions:[]}};
 const after={...before,appearance:structuredClone(before.appearance),revision:2};
 const view={width:1000,height:600,dpr:1,quality:'balanced',mode:'artistic',camera:{x:3,y:2,zoom:11},groundDetail:true};
 const root=fn(owner,before,view,0,false,1);root.capture({width:1000,height:600},new Map());
 assert.equal(allocated,1);
 const roof=after.appearance.objects[0].settings.roof;
 roof.profile='hipped';
 let flag=true,scene=after;
 const cases={
  profile(){},color(){roof.color='#112233ff'},height(){roof.visualHeightMetres=10},
  drag(){scene=before;flag=false},unknown(){flag=false},revision(){after.revision++},
  draft(){after.draft=true},plan(){after.plan={}},world(){after.worldId='b'},
  project(){after.project={}},scatter(){after.scatter={}},palette(){after.palette={}},
  artwork(){after.artwork={}},matching(){after.matching={}},entities(){after.entities=[]},
  defaults(){after.appearance.defaults.lighting={}},decoration(){after.appearance.decorationDensity=2},
  yard(){after.appearance.objects[0].settings.yard={}},weather(){after.appearance.objects[1].settings.roadFinish={weathering:60}},
  twoRoofs(){after.appearance.objects[1].settings.roof.profile='hipped'},
  missing(){after.appearance=null},camera(){view.camera.x+=1e-10},zoom(){view.camera.zoom++},
  dpr(){view.dpr=2},resize(){view.width++},lost(){lost=true},detail(){view.groundDetail=false}
 };
 if(!which)return Object.keys(cases);
 cases[which]();
 const result=fn(owner,scene,view,0,false,1,flag);
 assert.equal(!!result?.frame,['profile','color','height','drag'].includes(which),which);
 assert.equal(allocated,1);console.log('PASS',which);
}
for(const key of test())test(key);
