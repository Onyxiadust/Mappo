const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas'),fs=require('fs'),eq=require('node:util').isDeepStrictEqual
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}})
function take(file) {
 const source=fs.readFileSync(file,'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
 return new Function(source+';return {decorTabs,checkPlacementTags,placementTags,nwCreateEditorHost,nwPngScene,nwScatterPresentation,yardModel,nwValidateCanvas,freeYard,styledDecoration,r17WithFinish,yardUpdate,NW_CANVAS_SCHEMA,decorStyles}')()
}
const assert=require('node:assert/strict')
const api=take(process.env.RRS_CANDIDATE)
const cat=Object.keys(api.placementTags), kinds=api.NW_CANVAS_SCHEMA.properties.decorations.items.properties.kind.enum
assert.deepEqual([...kinds].sort(),[...cat].sort())
console.log('Schema',kinds.length,'missing',cat.filter(k=>!kinds.includes(k)),'extra',kinds.filter(k=>!cat.includes(k)))
const keys=['dunegrass','shells','riverstone','tuft','wildflowers','pebbles','forksign','bedrock','rockfall']
const rows=keys.map((k,i)=>api.styledDecoration(k,-40+9*i,0,-20+i*17,2))
const host=api.nwCreateEditorHost()
host.open(new Uint8Array(fs.readFileSync('Wayfarers-RDA-17.mappo.json')))
const v=host.view(),d=v.document,id=v.plan.roads[0].id
const finish=api.r17WithFinish(api.yardUpdate(v,api.freeYard,rows),[id],{surface:'dressed',weathering:86})
const update=host.previewCanvasAppearance({expectedRevision:v.revision,text:JSON.stringify({...finish,groundCoverage:51,groundDetail:67})})
host.applyMove(update,[])
const edited=host.view().document
assert.deepEqual(edited.canvas.decorations,rows)
assert.equal(edited.canvas.groundCoverage,51)
assert.equal(edited.canvas.groundDetail,67)
assert.equal(edited.canvas.objects.find(o=>o.targetId===id).settings.roadFinish.weathering,86)
host.undo()
assert.deepEqual(host.view().document.canvas,d.canvas)
host.redo()
assert.deepEqual(host.view().document.canvas,edited.canvas)
const out=host.save(),fresh=api.nwCreateEditorHost()
fresh.open(out)
assert.deepEqual(fresh.view().document.canvas,edited.canvas)
assert.deepEqual(fresh.view().document.project,d.project)
console.log('PASS nine additions, road finish, controls, undo, redo, fresh open preserving all canvas and project')

for(const stage of ['12B','15A','16','17','18','19','20']){
 const body=fs.readFileSync('MappoStudio-RDA-'+stage+'.html','utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
 const old=new Function(body+';return nwCreateEditorHost()')()
 if(['12B','15A','16','17'].includes(stage)){
  assert.throws(()=>old.open(out),/Canvas appearance/)
 }else{
  old.open(out)
  assert.deepEqual(old.view().document.canvas,edited.canvas)
 }
}
console.log('PASS earlier reader rejection and supported reader compatibility')
