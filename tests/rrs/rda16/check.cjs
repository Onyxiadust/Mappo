const {assert,fs,open,createCanvas,file}=require('./scene.cjs')
const html=process.env.RRS_CANDIDATE||'MappoStudio-RDA-16.html'
const {s,api,rows,host}=open(html)
const {nwDrawWaterScene,livingBanks,yardModel,freeYard}=api
const project=s.project, data=s.appearance, water=s.plan.areas.filter(a=>a.kind==='waterBody')
const instances=api.nwScatterPresentation(s.scatter,project,s.palette).instances
const from=(plan,appearance,existing=instances)=>yardModel(plan,project,s.scatter,existing,appearance).lots.get(freeYard).rows
const tagged=['cattails','rushes','shorestones','riverstone','dunegrass','shells','flotsam','pads']
for(const k of tagged){
 assert(rows.some(r=>r.kind===k),k)
 const rule=api.placementTags[k];assert(rule.tags.length&&rule.mode!=='manual')
}
assert(rows.some(r=>r.kind==='pads'&&r.variant===3))
const validate=items=>api.nwValidateCanvas({...api.nwEmptyCanvas(),landscapeEdited:true,decorations:items},project).state.decorations
assert.deepEqual(validate(rows),rows)
assert.deepEqual(from(s.plan,{...data,decorationDensity:0}),[])
const partial=from(s.plan,{...data,decorationDensity:35})
assert(partial.length>0&&partial.length<rows.length)
assert.deepEqual(from(s.plan,{...data,groundCoverage:0}),rows)
const stored=rows.filter(r=>!['riverstone','shells'].includes(r.kind))
assert.deepEqual(from(s.plan,{...data,landscapeEdited:true,decorations:stored}),stored)
assert.deepEqual(from(s.plan,{...data,landscapeEdited:true,decorations:[]}),[])
assert.deepEqual(from(s.plan,data),rows)
console.log('PASS density 0 / 35 / 100',0,partial.length,rows.length,'preserve edits, delete all, artwork coverage and validation')
const renamed={...s.plan,areas:s.plan.areas.map(a=>({...a,id:'e:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa:'+a.id.split(':').at(-1)}))}
assert.deepEqual(from(renamed,data),rows)
console.log('PASS identical geometry and ordinals with fresh entity namespace')
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]
function body(outer,holes=[],waterKind='lake',id='e:test:9'){
 return {id,kind:'waterBody',waterKind,polygons:[{outer,holes}]}
}
function plan(areas,extra={}){return {...s.plan,areas,paths:[],roads:[],bounds:{minX:-300,minY:-300,maxX:300,maxY:300},...extra}}
for(const reversed of [false,true]){
 const orient=arr=>reversed?arr.reverse():arr
 const shape=body(orient(rect(-50,-50,100,100)),[orient(rect(-20,-20,40,40)).reverse()])
 const [outer,hole]=livingBanks(shape)
 assert.equal(livingBanks(shape)[0],outer)
 assert(!outer.island&&hole.island)
 for(const [ring,w] of [[outer,50],[hole,20]]){
  const abs=offset=>{const p=ring.sample(10,offset);return Math.max(Math.abs(p.x),Math.abs(p.y))}
  assert.equal(abs(3),w+(ring.island?-3:3));assert.equal(abs(-3),w+(ring.island?3:-3))
 }
 const land=from(plan([shape]),data,[])
 assert(land.some(r=>r.kind==='shorestones'&&Math.max(Math.abs(r.x),Math.abs(r.y))<20))
}
console.log('PASS islands and reversed shorelines, correct land and water normals')
const narrow=body(rect(-180,-.62,360,1.24),[],'river')
assert(!from(plan([narrow]),data,[]).some(r=>r.kind==='riverstone'))
const river=body(rect(-180,-12,360,24),[],'river')
const test=from(plan([river]),data,[]).find(r=>r.kind==='riverstone')
assert(test)
for(const kind of ['bridgeSpan','accessPath','road']){
 const edge={kind,id:'e:test:11',width:10,points:[{x:test.x,y:-45},{x:test.x,y:45}]}
 const changed=from(plan([river],{[kind==='road'?'roads':'paths']:[edge]}),data,[])
 assert(!changed.some(r=>r.kind==='riverstone'&&Math.abs(r.x-test.x)<5+Math.hypot(3,1.6)*r.scale/2),kind)
}
for(const kind of ['building','parcel','terrainBand','waterBody']){
 const outer=rect(test.x-.3,test.y-.35,.6,.7)
 const obj={...body(outer,[],'lake','e:test:10'),kind}
 const changed=from(plan([river,obj]),data,[])
 assert(!changed.some(r=>r.kind==='riverstone'&&r.x===test.x&&r.y===test.y),kind)
}
console.log('PASS channel narrower than the rock, bridge deck, path, road, footprint, parcel, rim and intersecting water')
const old=open('MappoStudio-RV5-08.html').api
function paint(api,amount,groundDetail=true,owner=true,options={},bodies=water){
 const c=createCanvas(420,280);if(owner)c.ownerDocument=document
 const ctx=c.getContext('2d')
 const view={width:c.width,height:c.height,groundDetail,camera:{x:54,y:-9,zoom:12},waterOptions:()=>options}
 api.coverage(amount)
 assert(api.nwDrawWaterScene(ctx,bodies,view,s.worldId))
 return c.data()
}
const raw=paint(old,0)
assert(raw.equals(paint(api,0)))
assert(raw.equals(paint(api,92,false)))
const visible=paint(api,92)
assert(!raw.equals(visible))
assert(visible.equals(paint(api,92,true,false)))
assert(!visible.equals(paint(api,92,true,true,{bankColor:'#482f20'})))
assert(paint(api,92,true,true,{bankStrength:0}).equals(paint(old,0,true,true,{bankStrength:0})))
console.log('PASS water rendering, coverage zero and hidden detail equal RV5-08, authored banks, worker and main canvases match')
for(const name of ['Old-Trails-RDA-15A.mappo.json','Westmarch-RV5-06.mappo.json']){
 const b=new Uint8Array(fs.readFileSync(name));host.open(b)
 const doc=host.view().document, saved=host.save()
 host.open(saved)
 assert.deepEqual({...host.view().document,savedAt:doc.savedAt},doc)
 console.log('PASS earlier map native save and reopen',name)
}
