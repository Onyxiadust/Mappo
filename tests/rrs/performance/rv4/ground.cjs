const assert=require('node:assert/strict'),fs=require('node:fs')
const {Canvas,createCanvas}=require('@napi-rs/canvas')
globalThis.OffscreenCanvas=Canvas
const painters=[process.argv[2],process.argv[3]].map(v=>{
 const src=fs.readFileSync(v,'utf8')
 const a=src.indexOf('const countryPaint='),b=src.indexOf('\n})();',a)
 return new Function(src.slice(a,b+6)+';return countryPaint')()
})
const plan={areas:[{kind:'parcel',polygons:[{outer:[{x:-32,y:-14},{x:-2,y:38},{x:25,y:-5}]}]}],roads:[{width:6,points:[{x:-80,y:-80},{x:4,y:7},{x:100,y:104}]}]}
let count=0
for(const zoom of [.125,.8,1.1,3.9,4,8,13.1])for(const span of [0,480]){
 const outputs=painters.map(paint=>{
  const c=createCanvas(480,252).getContext('2d')
  paint(c,{...plan},{zoom,x:-1.234,y:2.3},480,252,75,span)
  return Buffer.from(c.getImageData(0,0,480,252).data)
 })
 assert(outputs[0].equals(outputs[1]),'ground mismatch at '+zoom+' span '+span)
 count++
}
console.log('PASS',count,'identical RGBA ground canvases across full and preview scales')
