const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}})
const src=fs.readFileSync(process.argv[3],'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
const {nwDrawNative,nwCliffStores}=new Function(src+';return {nwDrawNative,nwCliffStores}')()
function renderer(){
 const canvas=createCanvas(420,320);canvas.ownerDocument=document
 const ctx=canvas.getContext('2d'),store={items:new Map(),pixels:0,frame:0,active:true}
 nwCliffStores.set(ctx,store)
 return function({road=null,width=6,edge=40,slope=40,x=0}){
  const outer=[{x:-40,y:-22},{x:edge,y:-22},{x:43,y:24},{x:-40,y:24}]
  const area={kind:'terrainBand',id:'hill',depth:1,riseMm:8000,heightMm:8000,slopePercent:slope,generatedTerrain:true,polygons:[{outer,holes:[]}]}
  const roads=road===null?[]:[{id:'r',width,points:[{x:road,y:-43},{x:road,y:3}]}]
  const plan={roads,areas:[area],junctions:[]}
  store.frame++
  const prev=store.items.get(area.id)
  nwDrawNative(ctx,plan,{x,y:0,zoom:3},420,320,...Array(18),true)
  const item=store.items.get(area.id)
  assert(item&&item.used===store.frame)
  assert.equal(item.cut,road!==null)
  return {hit:item===prev,rgba:Buffer.from(ctx.getImageData(0,0,420,320).data)}
 }
}
const paint=renderer()
for(const [name,input,hit] of [
 ['hill',{},false],['add road',{road:4},false],['still',{road:4},true],['pan',{road:4,x:2},true],
 ['move road',{road:17,x:2},false],['resize road',{road:17,x:2,width:12},false],
 ['change slope',{road:17,x:2,width:12,slope:88},false],['reshape hill',{edge:29,road:17,x:2,width:12,slope:88},false],
 ['remove road',{edge:29,x:2,slope:88},false],['restore',{},false]]){
 const a=paint(input)
 assert.equal(a.hit,hit,name)
 const b=renderer()(input)
 assert(a.rgba.equals(b.rgba),name)
 console.log('PASS',name)
}
// Test that a panned crop never drops a newly visible rim.
const rendererAt=({nwDrawNative,nwCliffStores})=>{
 const canvas=createCanvas(480,270);canvas.ownerDocument=document
 const ctx=canvas.getContext('2d'),store={items:new Map(),pixels:0,frame:0,active:true}
 const outer=[{x:-280,y:-150},{x:-220,y:-240},{x:80,y:-160},{x:260,y:-60},{x:265,y:155},{x:-200,y:185}]
 const area={kind:'terrainBand',id:'large',depth:1,riseMm:8000,heightMm:8000,slopePercent:55,generatedTerrain:true,polygons:[{outer,holes:[]}]}
 const plan={roads:[],areas:[area],junctions:[]}
 nwCliffStores.set(ctx,store)
 return (x,y)=>{
  store.frame++
  nwDrawNative(ctx,plan,{x,y,zoom:4},480,270,...Array(18),true)
  return Buffer.from(ctx.getImageData(0,0,480,270).data)
 }
}
const original=fs.readFileSync(process.argv[2],'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
const before=new Function(original+';return {nwDrawNative,nwCliffStores}')()
const after={nwDrawNative,nwCliffStores}
const oldPaint=rendererAt(before),edgePaint=rendererAt(after)
for(const x of [-250,-220,-190,-100,0,100,200,230,240,270,248,0]){
 for(const y of [155,158,162,140,-160]){
  const actual=edgePaint(x,y),fresh=rendererAt(after)(x,y)
  const baseline=oldPaint(x,y),oldFresh=rendererAt(before)(x,y)
  for(let j=0;j<actual.length;j++){
   const diff=Math.abs(actual[j]-fresh[j])
   if(diff>2||diff>Math.abs(baseline[j]-oldFresh[j]))assert.fail('cache crop '+[x,y,j,diff])
  }
 }
}
console.log('PASS 60 viewport edge comparisons against fresh renders')
