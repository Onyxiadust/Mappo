const {open,assert,createCanvas}=require('./scene.cjs')
const before=open(process.argv[2])
const after=open(process.argv[3])
const {plan}=after.s
const W=520,H=350
const building=plan.areas.find(a=>a.kind==='building')
const testRoad=plan.roads.find(r=>r.incline)||plan.roads[0]
const tests=[
 ['building',building.polygons[0].outer[0],[building.id]],
 ['group',plan.areas.find(a=>a.kind==='settlement').polygons[0].outer[0],plan.areas.filter(a=>a.kind==='settlement'||a.kind==='region').map(a=>a.id)],
 ['street',plan.roads[2].points[0],[plan.roads[2].id]],
 ['incline',testRoad.points[0],[testRoad.id]],
 ['junction',plan.junctions[0].position,[plan.junctions[0].id]],
]
for(const pathKind of ['bridgeSpan','accessPath']){
 const p=plan.paths.find(a=>a.kind===pathKind)
 if(p)tests.push([pathKind,p.points[0],[p.id]])
}
console.log('Roads with incline:',plan.roads.filter(r=>r.incline).length,'bridges:',plan.paths.filter(a=>a.kind==='bridgeSpan').length)
function pixels(engine,pt,opt,fast){
 const canvas=createCanvas(W,H),ctx=canvas.getContext('2d')
 canvas.ownerDocument=document
 const {api,s}=engine
 const frame=api.nwComposePresentation(s,{width:W,height:H,camera:{x:pt.x,y:pt.y,zoom:6}})
 if(fast){
  api.nwRenderPresentation(ctx,frame,{contrastOutlines:true})
  ctx.lineJoin='miter';ctx.lineCap='butt'
 }
 api.nwRenderPresentation(ctx,frame,{...opt,contrastOutlines:true,feedbackOnly:fast})
 return ctx.getImageData(0,0,W,H).data
}
for(const [name,pt,ids] of tests){
 for(const opt of [{hover:ids[0]},{selected:ids}]){
  const a=pixels(before,pt,opt,false),b=pixels(after,pt,opt,true)
  let changed=0,max=0
  for(let i=0;i<a.length;i++){const diff=Math.abs(a[i]-b[i]);if(diff>0)changed++;max=Math.max(max,diff)}
  console.log(name,opt.hover?'hover':'selection',changed,'changed channels, max delta',max)
  // Skia can quantize the seam on the 8px junction circle differently
  // with a fresh viewport's butt cap. All other pixels must match exactly.
  if(name==='junction'){
   assert(max<=5 && changed<=120)
   for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
    const x=(i>>2)%W-W/2,y=Math.floor(i/4/W)-H/2
    assert(Math.hypot(x,y)<14)
   }
  }else assert.equal(changed,0)
 }
}
const bytes=new Uint8Array(require('fs').readFileSync(require('node:path').join(__dirname,'../Bank-Fit-Bridges.mappo.json')))
before.host.open(bytes);after.host.open(bytes)
before.s=before.scene();after.s=after.scene()
const deck=after.s.plan.paths.find(a=>a.kind==='bridgeSpan')
assert(deck)
// Both RDA-20 and the restored editor can fully render bridge spans.
for (const option of [{hover:deck.id},{selected:[deck.id]}]) {
 const original = pixels(before,deck.points[0],option,false)
 const complete = pixels(after,deck.points[0],option,false)
 const feedback = pixels(after,deck.points[0],option,true)
 assert(Buffer.from(original).equals(Buffer.from(complete)),'bridge full')
 assert(Buffer.from(complete).equals(Buffer.from(feedback)),'bridge emphasis')
}
console.log('PASS bridge hover and selection, focus compositing and junction antialiasing')
