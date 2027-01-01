// Check an existing RDA-17 map as well as the constraints on Suncrest.
// The policy and ordering checks here inject model inputs, without
// constructing policy records in the saved document.
const {open,fs,assert}=require('./scene.cjs')
const old='MappoStudio-RDA-17.html',app='MappoStudio-RDA-18.html'
const map=new Uint8Array(fs.readFileSync('Wayfarers-RDA-17.mappo.json'))
const prev=open(old,map),next=open(app,map)
assert.equal(next.s.plan.areas.filter(a=>a.kind==='terrainBand').length,0)
assert.deepEqual(prev.rows,next.rows)
const bytes=v=>v.render(0,0,6,525,345).data()
assert(bytes(prev).equals(bytes(next)))
console.log('PASS Wayfarers flat terrain preserves layout and RGBA at the same view',prev.rows.length)
const {s,api,rows}=open(app)
const instances=api.nwScatterPresentation(s.scatter,s.project,s.palette).instances
const isStone=d=>d.kind==='bedrock'||d.kind==='rockfall'
const survey=(areas=s.plan.areas,delta={},other={})=>{
 const project={...s.project,world:{...s.project.world,...delta}}
 return api.yardModel({...s.plan,areas},project,s.scatter,instances,{...s.appearance,...other}).lots.get(api.freeYard).rows
}
const bands=s.plan.areas.filter(a=>a.kind==='terrainBand')
const root=bands[0].id
assert.equal(rows.filter(isStone).length,17)
assert.deepEqual(rows,survey(undefined,{entities:s.project.world.entities.slice().reverse()}))
for(const policies of [{locks:[{targetId:root}]},{rules:[{decision:'deny',targetId:root}]}]){
 assert.equal(survey(undefined,{policies}).filter(isStone).length,0)
}
assert.equal(survey(s.plan.areas.map(a=>a.kind==='terrainBand'?{...a,riseMm:-a.riseMm,heightMm:-a.heightMm}:a)).filter(isStone).length,0)
assert.equal(survey(s.plan.areas.map(a=>a.kind==='terrainBand'?{...a,slopePercent:20}:a)).filter(d=>d.kind==='rockfall').length,0)
assert.equal(survey(undefined,{}, {decorationDensity:0}).filter(isStone).length,0)
console.log('PASS reversed entity order, root lock, denied root, excavations, low grades, zero density')
