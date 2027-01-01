const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync(process.argv[3],'utf8')
const code=fs.readFileSync(require('node:path').join(__dirname,'layer.js'),'utf8')
assert(src.includes(code))
let attached=null,cleared=0
const canvas={width:1600,height:900,isConnected:true,before(node){attached=node}}
const ctx={save(){},restore(){},resetTransform(){},clearRect(...args){
 assert.deepEqual(args,[0,0,canvas.width,canvas.height]);cleared++
}}
const doc={createElement:()=>({style:{},setAttribute(){},replaceChildren(node){this.firstChild=this.lastChild=node},remove(){attached=null}})}
const win={CSS:{supports:()=>true}}
const api=new Function('doc','win','canvas','ctx',code+';return {presentCameraLayer,dropCameraLayer}')(doc,win,canvas,ctx)
const surface={style:{},ownerDocument:doc,getContext:()=>({isContextLost:()=>false})}
const crop=new Function(src.slice(src.indexOf('function nwPreviewCrop('),src.indexOf('function nwSlowPreviewMiss('))+';return nwPreviewCrop')()
for(const ratio of [.65,1,1.25,1.5,2]){
 for(const scale of [.92,1,1.18,1.4]){
  const image={w:1600,h:900,surface,ratio,camera:{x:20,y:-4,zoom:4},original:true}
  const camera={x:25,y:1,zoom:scale*4}
  const c=crop(image,camera,1280,720)
  assert(api.presentCameraLayer(image,c.x,c.y,c.scale,1280,720))
  assert.equal(attached.firstChild,surface)
  const [,tx,ty,s]=surface.style.transform.match(/translate3d\(([^p]+)px,([^p]+)px,0\) scale\((.+)\)/).map(Number)
  for(const [x,y] of [[0,0],[25,1],[66,17]]){
   assert(Math.abs(tx+s*ratio*(800+(x-20)*4)-(640+(x-camera.x)*camera.zoom))<1e-7)
   assert(Math.abs(ty+s*ratio*(450-(y+4)*4)-(360-(y-camera.y)*camera.zoom))<1e-7)
  }
 }
}
api.dropCameraLayer();assert(!attached);assert.equal(cleared,20)
canvas.isConnected=false;assert(!api.presentCameraLayer({surface,ratio:1},0,0,1,1280,720))
canvas.isConnected=true;win.CSS=null;assert(!api.presentCameraLayer({surface,ratio:1},0,0,1,1280,720))
assert(!attached)
console.log('PASS 60 map points at five backing scales and four zoom ratios, detach and unsupported CSS fallback')
