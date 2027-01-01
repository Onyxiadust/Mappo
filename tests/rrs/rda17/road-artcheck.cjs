const {createCanvas,Canvas,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas')
const fs=require('fs'),assert=require('node:assert/strict')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>Object.assign(createCanvas(1,1),{setAttribute(){}})}})
const src=fs.readFileSync(process.argv[2]||'MappoStudio-RDA-17.html','utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
const api=new Function(src+';return {decorStyles,decorThumb,styledDecoration,decorTabs,placementTags,lifeSizes,nwValidateCanvas,nwEmptyCanvas,streetPaint,decorRecord,validateDecorations}')()
const c=createCanvas(1080,955),ctx=c.getContext('2d')
const validate=records=>api.nwValidateCanvas({...api.nwEmptyCanvas(),decorations:records},{world:{entities:[]}}).state.decorations
const legacy=api.decorRecord('trough')
assert(!Object.hasOwn(legacy,'variant'));assert.deepEqual(validate([legacy]),[legacy])
assert.throws(()=>validate([{...legacy,variant:2}]))
const old=api.decorRecord('signpost')
assert.deepEqual(validate([old]),[old])
assert.throws(()=>validate([{...old,forkAngle:70}]))
const sample=api.styledDecoration('forksign',1.5,1.5,90,0)
for(const angle of [0,39,56.9,181,270])assert.throws(()=>validate([{...sample,forkAngle:angle}]))
let checks=0
const groups=[['forksign','Fork signpost','Everyday'],['tuft','Grass tuft','Plants'],['pebbles','Roadside stones','Plants'],['wildflowers','Wildflowers','Plants'],['trough','Water trough','Everyday']]
for(const [n,[k,label,tab]] of groups.entries()){
 const options=api.decorStyles[k],rule=api.placementTags[k]
 assert(rule.tags.some(t=>['wayside','verge','fork'].includes(t)))
 assert(api.decorTabs.some(([category,items])=>category===tab&&items.some(([key,name])=>key===k&&name===label)))
 const [w,h]=api.lifeSizes[k]
 const width=c.width/options.length
 for(let v=0;v<options.length;v++){
  const thumb=api.decorThumb(document,k,v)
  assert(thumb.width&&thumb.height)
  const record=api.styledDecoration(k,0,0,0,v)
  if(k==='forksign')record.forkAngle=[110,70,142][v]
  if(k==='pebbles')record.density=[63,31,100][v]
  assert.deepEqual(validate([record]),[record])
  assert.throws(()=>validate([{...record,variant:options.length}]))
  const x=width*v,y=n*191,z=152/Math.max(w*.68,h)
  ctx.save();ctx.translate(x,y)
  ctx.fillStyle=['#b2bb80','#c4ca82','#dfc69c','#baca85','#d9c199'][n];ctx.fillRect(0,0,width,191)
  ctx.fillStyle='#153e36';ctx.fillRect(0,0,width,33)
  ctx.font='bold 17px serif';ctx.fillStyle='#f9f2d5';ctx.fillText(label+'   ·   '+options[v],14,22)
  api.streetPaint(ctx,k,v,width/2,109,z,0,record);ctx.restore()
  const tests=k==='forksign'?[40,73,120,145,180]:[null]
  for(const t of tests)for(const turn of [-179,-134,-89,-45,0,27,87,101,177]){
   const f=createCanvas(312,312),p=f.getContext('2d'),scale=92
   api.streetPaint(p,k,v,156,156,scale,turn,t?{...record,forkAngle:t}:record)
   const bytes=p.getImageData(0,0,312,312).data
   let area=0,over=0;const a=turn*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a)
   for(let i=3;i<bytes.length;i+=4){
    if(bytes[i]<=9)continue
    const dx=((i>>2)%312-155.5)/scale,dy=(Math.floor((i>>2)/312)-155.5)/scale
    const u=dx*ca-dy*sa,b=dy*ca+dx*sa
    over=Math.max(over,Math.abs(u)-w/2,Math.abs(b)-h/2)
    area++
   }
   assert(area>100)
   assert(over<(k==='trough'?.23:.018),JSON.stringify({k,v,t,turn,over}))
   checks++
  }
 }
 console.log('PASS style choices, tags, menu, legacy saves and rotations',k,options)
}
console.log('PASS',checks,'rotation bounds including shadows and angled fork extremes')
