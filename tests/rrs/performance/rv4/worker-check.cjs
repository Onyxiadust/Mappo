const fs=require('fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {Canvas,createCanvas}=require('@napi-rs/canvas')
function get(v){
 const s=fs.readFileSync(v,'utf8')
 const a=s.indexOf('const countryPaint=')
 return s.slice(a,s.indexOf('\n})();',a)+6)+';return countryPaint'
}
let queue=[],blob,port,posts=0,terminated=0,timeout,received=0
class SimWorker{
 constructor(){
  port=this
  this.scope={self:{postMessage:(rows,transfer)=>{
   received+=rows.rows.length
   this.onmessage({data:structuredClone(rows,{transfer})})
  }}}
  Function('self',blob)(this.scope.self)
 }
 postMessage(data,transfer){
  posts++;assert(data.jobs.length<=8)
  const message=structuredClone(data,{transfer})
  queue.push(()=>this.scope.self.onmessage({data:message}))
 }
 terminate(){terminated++}
}
function build(v,worker=SimWorker){
 return Function('Worker','OffscreenCanvas','URL','Blob','setTimeout','clearTimeout',get(v))(worker,Canvas,
 {createObjectURL(v){blob=v.s;return 'test'},revokeObjectURL(){}},class{constructor(parts){this.s=parts.join('')}},fn=>{timeout=fn},()=>{})
}
const plan={areas:[{kind:'building',polygons:[{outer:[{x:-10,y:-8},{x:3,y:20},{x:24,y:-5}]}]}],roads:[{width:6,points:[{x:-80,y:-80},{x:4,y:7},{x:100,y:104}]}]}
const other={areas:[],roads:[]},old=build(process.argv[2]),next=build(process.argv[3])
const view=(zoom,x=0)=>({camera:{x,y:0,zoom},width:640,height:400})
function render(draw,p,v){
 const ctx=createCanvas(v.width,v.height).getContext('2d')
 draw(ctx,p,v.camera,v.width,v.height,75)
 return Buffer.from(ctx.getImageData(0,0,v.width,v.height).data)
}
function drain(){while(queue.length)queue.shift()()}
for(const z of [.75,1.1,3,4,7.2,12]){
 const v=view(z)
 next.warm(plan,v);drain()
 assert.deepEqual(render(next,plan,v),render(old,plan,v))
}
assert(received>0)
next.warm(other,view(1.1));next.warm(plan,view(1.1,3000));next.warm(plan,view(1.1))
assert.equal(queue.length,1)
drain()
for(const p of [plan,other])assert.deepEqual(render(next,p,view(1.1)),render(old,p,view(1.1)))
next.warm(other,view(8));drain()
assert.deepEqual(render(next,other,view(8)),render(old,other,view(8)))
timeout();assert.equal(terminated,1)
next.warm(plan,view(8,2000));port.onerror({});drain()
assert.equal(terminated,2)
const denied=build(process.argv[3],class{constructor(){throw Error('blocked')}})
for(const draw of [denied,next]){
 draw.warm(plan,view(7,1000))
 assert.deepEqual(render(draw,plan,view(7,1000)),render(old,plan,view(7,1000)))
}
console.log('PASS',posts,'batches',received,'transferred tiles, exact RGBA, geometry changes, superseded requests, idle teardown, blocked worker and late replies')
