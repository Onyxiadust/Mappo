const assert=require('node:assert/strict'),fs=require('fs')

const html=fs.readFileSync(process.argv[3],'utf8')
// Stop at the end of the camera caches. Village paint follows them in RDA-19.
const code=html.slice(html.indexOf('const nwStillBases='),html.indexOf(html.includes('const r19LandCache=')?'const r19LandCache=':'function nwRenderPresentation('))
let copies=0,lost=false,allocations=0
const owner={canvas:{}},scene={},view={width:1600,height:898,camera:{x:0,y:0,zoom:4},quality:'maximum',groundDetail:true,waterDetail:true,roadDetail:true,dpr:1,mode:'artistic'}
const make=()=>{allocations++;return {getContext:()=>({drawImage(){copies++},isContextLost:()=>lost})}}
const run=Function('nwRenderBuffer','nwCliffStores','countryCoverage',code+';return nwStillBase')(make,new WeakMap(),45)
const base=(opts={},sc=scene)=>run(owner,sc,{...view,...opts},1280,false)
const paint=(opts={},sc=scene)=>{
 const r=base(opts,sc)
 assert(r.capture)
 r.capture({width:opts.width||view.width,height:opts.height||view.height},copies)
 if(!lost)assert.equal(base(opts,sc).frame.depths,copies-1)
}
paint()
assert.equal(copies,1)
if(html.includes('const r19LandCache=')){
 assert(run(owner,scene,view,1280,false,33).capture)
 console.log('PASS ground detail change invalidates the terrain base')
}
// RDA-16 can keep the old base on a road-detail change. RDA-17
// bakes the verge and curb into it, so the two bases must now differ.
{
 assert.equal(base({architecture:{roofDetail:false}}).frame.depths,0)
 paint({roadDetail:false})
 assert.equal(copies,2)
 assert.equal(base({roadDetail:false}).frame.depths,1)
 paint({roadDetail:true})
 assert.equal(copies,3)
 assert.equal(base().frame.depths,2)
 console.log('PASS switched road detail off and on, one capture at each change and exact reuse on repeat')
}
paint({camera:{x:.01,y:0,zoom:4}})
paint({camera:{x:.01,y:0,zoom:3}})
paint({waterDetail:false})
paint({groundDetail:false})
paint({},owner)
paint()
assert.equal(allocations,1)
lost=true;paint()
lost=false;paint()
for(const width of [3840,5120,7680])paint({width,height:width===7680?2160:1080})
assert.equal(base({width:8193}),null)
assert.equal(base({width:7680,height:2162}),null)
assert.equal(base({width:1600.25}),null)
assert.equal(base({width:4800,height:1080,dpr:2}),null)
console.log('PASS first frame capture, exact pose, fractional shifts, scale, quality layers, scene, context loss, surface reuse, ultrawide sizes and bounds')
