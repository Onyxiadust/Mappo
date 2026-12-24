const {readFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const text=v=>readFileSync(v,'utf8')
function fragment(src,from,to){
 const i=src.indexOf(from),j=src.indexOf(to,i)
 assert(i>=0&&j>i); return src.slice(i,j)
}
let cpuFonts=0,lookups=0,surfaces=0,blits=0,labels=0,allocated=[]
function pen(connected){
 return new Proxy({
  set font(t){if(connected)cpuFonts++},get font(){return 'bold 15px Georgia, serif'},
  measureText(s){lookups++;return {width:[...s].length*7}},
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}},canvas:{ownerDocument:{}},
  fillText(){if(connected)labels++},drawImage(s){blits++;assert(!s.lost)},
  isContextLost(){return this.lost===true},lost:false
 },{get:(o,k)=>k in o?o[k]:()=>{}})
}
class TestCanvas{
 constructor(w,h){surfaces++;this.ctx=pen(false);allocated.push(this.ctx)}
 getContext(){return this.ctx}
}
function signs(v){
 return new Function('OffscreenCanvas',fragment(text(v),'function nwDrawTradeSigns(','// RT-04')+';return nwDrawTradeSigns;')(TestCanvas)
}
const reference=signs(process.argv[2]),paint=signs(process.argv[3])
const metrics=new Map(),ctx=pen(true)
const rows=['Inn','Shop','商店','Inn','Bridge across the very wide river near the valley'].map((title,i)=>({id:i,point:{x:120+i*196,y:210},text:title,selected:false,rise:45}))
const expected=reference(ctx,rows,1120,530,[])
cpuFonts=labels=0
assert.deepEqual(paint(ctx,rows,1120,530,[],metrics,true),expected)
assert.equal(labels,expected.length);assert.equal(blits,0)
const warm={surfaces,lookups,cpuFonts}
for(let n=0;n<120;n++)assert.deepEqual(paint(ctx,rows,1120,530,[],metrics),expected)
assert.deepEqual({surfaces,lookups,cpuFonts},warm)
assert.equal(blits,expected.length*120)
allocated.at(-1).lost=true
assert.deepEqual(paint(ctx,rows,1120,530,[],metrics),expected)
assert.equal(surfaces,warm.surfaces+1)
for(let i=0;i<350;i++)paint(ctx,[{...rows[0],text:'Hall '+i}],1120,530,[],metrics)
assert(metrics.tiles.size<=48&&metrics.size<=256)
console.log('PASS 120 moving frames with no live font changes, new canvases or text measurement after warm-up. Unicode, truncation, original placements, lost plaque and cache limits passed.')
const frames=new Function(fragment(text(process.argv[3]),'function nwCreateMapFrames(','function nwMapBacking(')+';return nwCreateMapFrames;')()
let now=0,n=0,raf=new Map(),timeouts=new Map(),calls=[]
function put(list,f){list.set(++n,f);return n}
function fire(list,ms){now+=ms;const k=list.keys().next().value,f=list.get(k);assert(f); list.delete(k);f(now)}
const win={performance:{now:()=>now},requestAnimationFrame:f=>put(raf,f),cancelAnimationFrame:k=>raf.delete(k),setTimeout:f=>put(timeouts,f),clearTimeout:k=>timeouts.delete(k)}
const api=frames(win,(moving,restore)=>{calls.push([moving,restore]);return moving})
api.queue(true,false,now+30);fire(raf,146)
assert.deepEqual(calls,[[true,false]]) // overdue frame still presents the current camera
fire(timeouts,1);fire(raf,80)
assert.equal(calls.length,1)
api.resume();api.queue(true);fire(raf,15);assert.equal(calls.length,2)
fire(timeouts,301);fire(raf,86);fire(raf,91)
assert.deepEqual(calls.at(-1),[false,true]);assert(!api.pending())
api.queue(true,false,now+40);fire(raf,43);assert.deepEqual(calls.at(-1),[false,true])
api.queue(false,true);fire(raf,60);api.cancel();assert(!raf.size&&!timeouts.size)
api.queue();fire(raf,500);assert.deepEqual(calls.at(-1),[false,false])
console.log('PASS late preview, interrupted restore, bounded retry, normal timing, cancellation and immediate edit')
