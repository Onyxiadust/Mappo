// node --expose-internals tests/batch16/world.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const e=new Function(prefix+'return {nwCreateEditorHost,nwPngScene,nwPngBounds,nwPngFrame,nwFitCamera,nwWorldToScreen,nwScatterPresentation,yardModel,lifeSizes,nwAdminLayerPlan};'+suffix)();
const h=e.nwCreateEditorHost(),v=h.generate({preset:'small',name:'UItest',seed:42});
const scene=e.nwPngScene(v),{plan,project,scatter,palette,appearance}=scene;
const {nwPngFrame,nwPngBounds,nwFitCamera,nwWorldToScreen}=e;
const seed=JSON.stringify(v.document),base=nwPngBounds(scene);
assert.deepEqual(base,plan.bounds);
const viewport={camera:{x:45,y:30,zoom:11},width:1440,height:810};
const crop=nwPngFrame('view',1920,1080,base,viewport);
const tree=(kind,x,y,scale=1)=>({kind,x,y,turn:0,points:[],size:kind==='oak'?1.6:3.1,scale,variant:1,independent:true});
const make=(decorations,decorationEdits=[])=>({...scene,appearance:{...appearance,decorations,decorationEdits}});
const check=(bounds,row,radius)=>{
 for(const [width,height] of [[1920,1080],[1440,900],[390,740],[320,568]]){
  const cameras=[nwPngFrame('city',width,height,bounds,viewport).camera,nwFitCamera(bounds,width,height)];
  for(const camera of cameras){
   const {x,y}=nwWorldToScreen(row,camera,width,height),d=radius*camera.zoom;
   assert(x-d>=0&&y-d>=0&&x+d<=width&&y+d<=height,JSON.stringify({camera,row,bounds}));
  }
 }
 assert.deepEqual(nwPngFrame('view',1920,1080,bounds,viewport),crop);
};
for(const kind of ['birch','oak','spruce','pear','cherry']){
 const row=tree(kind,-34.938,35.05),s=make([row]),bounds=nwPngBounds(s);
 check(bounds,row,kind==='oak'?1.6:e.lifeSizes[kind][0]/2);
 assert.deepEqual(nwPngBounds(s,{detail:false}),base);
 assert.deepEqual(nwPngBounds({...s,plan:{...plan,hideDecor:true}}),base);
}
const replacement=tree('birch',228,-54,2);
const edited=make([],[{source:'v1:verge:1',origin:'f'.repeat(32),replacement}]);
check(nwPngBounds(edited),replacement,3.1);
assert.deepEqual(nwPngBounds(make([],[{source:'v1:verge:1',origin:'f'.repeat(32)}])),base);
console.log('PASS UI-11 independent trees, moved replacement, removal, crown margins and fixed crop');
const solo={...plan,areas:[],roads:[],paths:[],junctions:[],decorOnly:true,decorPlan:plan};
const both=[tree('birch',-34.938,35.05),tree('oak',-34.938,-52)];
for(const row of both)check(nwPngBounds({...make(both),plan:solo},{filtered:true}),row,1.6);
const empty={...solo,hideDecor:true};
assert.deepEqual(nwPngBounds({...scene,plan:empty},{filtered:true}),base);
const road={points:[{x:2,y:5},{x:10,y:20}],width:4};
assert.deepEqual(nwPngBounds({...scene,plan:{...empty,roads:[road]}},{filtered:true}),{minX:0,minY:3,maxX:12,maxY:22});
assert.equal(JSON.stringify(v.document),seed);
console.log('PASS UI-13 combined trees, hidden and isolated content, empty fit fallback and unchanged map');
