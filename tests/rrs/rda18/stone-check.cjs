'use strict'
// Run from the archive root. Color, density, menu placement, native save
// validation, and the conservative oriented footprint, including shadows.
const {createCanvas,Canvas,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas')
const fs=require('node:fs'),assert=require('node:assert/strict')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>Object.assign(createCanvas(1,1),{setAttribute(){}})}})
const src=fs.readFileSync(process.argv[2]||'MappoStudio-RDA-18.html','utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
const api=new Function(src+';return {decorStyles,decorThumb,styledDecoration,decorTabs,placementTags,lifeSizes,nwValidateCanvas,nwEmptyCanvas,streetPaint,decorRecord,validateDecorations}')()
const c=createCanvas(1230,980),ctx=c.getContext('2d')
const validate=records=>api.nwValidateCanvas({...api.nwEmptyCanvas(),decorations:records},{world:{entities:[]}}).state.decorations
const groups=[['bedrock','Exposed bedrock','rim'],['rockfall','Fallen stones','base']]
const dims=336,mid=dims/2,scale=39
const f=createCanvas(dims,dims),p=f.getContext('2d')
let checks=0
for(const [n,[k,label,tag]] of groups.entries()){
 const options=api.decorStyles[k],rule=api.placementTags[k]
 assert.deepEqual(options,['Sandstone','Slate','Lichen'])
 assert.equal(rule.mode,'landscape')
 assert(rule.tags.includes(tag))
 if(k==='bedrock')assert(rule.tags.includes('summit'))
 assert(api.decorTabs.some(([category,items])=>category==='Plants'&&items.some(([key,name])=>key===k&&name===label)))
 const [w,h]=api.lifeSizes[k]
 const width=c.width/options.length
 for(let v=0;v<options.length;v++){
  const thumb=api.decorThumb(document,k,v)
  assert(thumb.width&&thumb.height)
  const record=api.styledDecoration(k,0,0,0,v)
  assert.deepEqual(validate([record]),[record])
  assert.throws(()=>validate([{...record,variant:options.length}]))
  for(const d of [101,-1,45.2])assert.throws(()=>validate([{...record,density:d}]))
  const z=n?49:55
  for(const [j,turn] of [0,-21].entries()){
   ctx.save();ctx.translate(width*v,(n*2+j)*245)
   ctx.fillStyle=n?'#b4ba80':'#d3b07b';ctx.fillRect(0,0,width,245)
   ctx.fillStyle='#153e36';ctx.fillRect(0,0,width,32)
   ctx.font='bold 17px serif';ctx.fillStyle='#f9f2d5';ctx.fillText(label+'   ·   '+options[v]+'   ·   '+(j?'35%':'80%'),17,22)
   api.streetPaint(ctx,k,v,width/2,143,z*(j?.73:1),turn,{...record,density:j?35:80});ctx.restore()
  }
  for(const d of [0,35,55,80,100]){
   const row={...record,density:d}
   assert.deepEqual(validate([row]),[row])
   for(const turn of [-180,-163,-142,-123,-97,-65,-45,-29,-10,0,25,36,52,80,90,112,125,143,169,180]){
    p.clearRect(0,0,dims,dims)
    api.streetPaint(p,k,v,mid,mid,scale,turn,row)
    const bytes=p.getImageData(0,0,dims,dims).data
    let area=0,over=0;const a=turn*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a)
    for(let i=3;i<bytes.length;i+=4){
     if(bytes[i]<=8)continue
     const dx=((i>>2)%dims-mid+.5)/scale,dy=(Math.floor((i>>2)/dims)-mid+.5)/scale
     const u=dx*ca-dy*sa,b=dy*ca+dx*sa
     over=Math.max(over,Math.abs(u)-w/2,Math.abs(b)-h/2);area++
    }
    assert(area>100)
    assert(over<.018,JSON.stringify({k,v,d,turn,over}))
    checks++
   }
  }
  for(const zoom of [1,3,6,12,21,64,390]){
   p.clearRect(0,0,dims,dims)
   api.streetPaint(p,k,v,mid,mid,zoom,66,{...record,density:100})
  }
 }
 console.log('PASS style choices, tags, menu and save validation',k,options)
}
console.log('PASS',checks,'rotation bounds with shadows and all five test densities')
