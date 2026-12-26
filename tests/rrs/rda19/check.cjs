// Exercise the two native renderers on the exact same map, including a live edit.
'use strict'
const {open,assert,createCanvas,overview}=require('./scene.cjs')
const a=open('MappoStudio-RDA-19.html'),b=open('MappoStudio-RDA-18.html')
assert.deepEqual(a.data.items,b.data.items)
const snapshot=()=>{const {savedAt,...data}=JSON.parse(Buffer.from(a.host.save()));assert(Number.isFinite(Date.parse(savedAt)));return data}
const saved=snapshot()
function paint(app,pose=overview,view={},options={}){
 const [x,y,zoom]=pose,c=createCanvas(310,228)
 c.ownerDocument=document
 app.api.nwRenderPresentation(c.getContext('2d'),app.api.nwComposePresentation(app.s,{width:310,height:228,camera:{x,y,zoom},...view}),options)
 return Buffer.from(c.data())
}
for(const view of [{mode:'physical'},{groundDetail:false}]){
 assert(paint(a,overview,view).equals(paint(b,overview,view)))
 console.log('PASS identical native pixels',view)
}
a.api.coverage(0);b.api.coverage(0)
assert(paint(a).equals(paint(b)))
console.log('PASS identical ground coverage off')
a.api.coverage(90);b.api.coverage(90)
assert(!paint(a).equals(paint(b)))
const target=o=>o.r.kind==='hearthforge'
const forge=a.data.items.find(target)
const pos=[forge.x,forge.y,61]
const frame=(transform)=>({yardUI:{frame:d=>d.items.flatMap(o=>target(o)?transform(o):o)}})
const near=opts=>paint(a,pos,{},opts)
const start=near()
const off=near(frame(o=>({...o,r:{...o.r,groundDetail:0}})))
const full=near(frame(o=>({...o,r:{...o.r,groundDetail:100}})))
const remove=near(frame(()=>[]))
const move=near(frame(o=>({...o,x:o.x+35,y:o.y+12})))
assert(!off.equals(full))
assert(!off.equals(remove))
assert(!start.equals(remove))
assert(move.equals(remove))
assert(start.equals(near()))
assert.deepEqual(snapshot(),saved)
console.log('PASS item detail override, moved and removed forge leave identical old ground, cancelled draft restores original pixels and all saved fields except the save timestamp')
