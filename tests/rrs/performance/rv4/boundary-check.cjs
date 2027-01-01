const assert=require('node:assert/strict'),fs=require('node:fs')
const html=fs.readFileSync(process.argv[3],'utf8')
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const cadence=new Function(slice('function nwWheelCadence(','function nwMapBacking(')+';return nwWheelCadence')()
const pace=cadence()
for (const time of [100,130,162,200,322]){pace.record(time);assert.equal(pace.deadline(),0)}
pace.record(530);assert.equal(pace.deadline(),946)
pace.record(854);assert.equal(pace.deadline(),1454)
pace.record(902);assert.equal(pace.deadline(),1388)
pace.record(940);pace.record(975);assert.equal(pace.deadline(),0)
pace.record(1200);assert.equal(pace.deadline(),1650)
pace.record(1990);assert.equal(pace.deadline(),0)
const source=slice(' let panInk=null,inkShown=false;',' function renderMap(navigating')
let last,count=0
const factory=new Function('nwDrawSettlementBorders',`
const pen={clearRect(){},setTransform(){},resetTransform(){}};
const doc={createElement(){return {style:{},getContext:()=>pen,remove(){},setAttribute(){},append(){}}}}
const canvas={after(){}},layerShown=true,selectedId=null,hoverId=null,review=null,diagnosticError=null,
surveyMode='off',vertexMode=()=>'off',workbench={fullControls:false},settlementPicking=()=>true,NW_TERRAIN_ADMISSION=true;
const ids=new Set(['town']),adminAllowed=()=>ids,plan={areas:[{kind:'settlement',id:'town'}]}
let camera,gesture;
${source}
return (next,w,h,dpr,g=null)=>{camera=next;gesture=g;inkShown=false;return movePanInk(null,plan,w,h,dpr)&&panInk.tile.style.transform}
`)
const draw=factory((pen,areas,allowed,sel,hov,camera,w,h)=>{last={camera,w,h};count++})
const w=901,h=487
for(const [x,y,z,expected] of [[0,0,8,1],[3,-1,7.4,1],[-4,2,8.8,1],[5,2,7,1],[0,0,6.5,2],[200,100,6.4,3],[200,100,7.9,4]]){
 const value=draw({x,y,zoom:z},w,h,1.5)
 assert.equal(count,expected)
 const [,tx,ty,scale]=value.match(/translate3d\(([^p]+)px,([^p]+)px,0\) scale\((.+)\)/).map(Number)
 assert(tx<=-2&&ty<=-2&&tx+last.w*scale>=w+2&&ty+last.h*scale>=h+2)
 for(const [u,v]of [[6,-10],[0,0],[20.5,70]]){
  assert(Math.abs(tx+scale*(last.w/2+(u-last.camera.x)*last.camera.zoom)-(w/2+(u-x)*z))<1e-8)
  assert(Math.abs(ty+scale*(last.h/2-(v-last.camera.y)*last.camera.zoom)-(h/2-(v-y)*z))<1e-8)
 }
}
assert(!draw({x:0,y:0,zoom:8},5120,1440,1))
assert(!draw({x:0,y:0,zoom:8},w,h,1,{cameraPan:false}))
console.log('PASS ordinary scroll, spaced wheel events, capped wait, reset, border alignment, zoom coverage and fallback')
