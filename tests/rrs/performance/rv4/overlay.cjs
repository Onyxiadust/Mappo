const fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,Path2D}=require('@napi-rs/canvas')
function load(v){
 const s=fs.readFileSync(v,'utf8')
 const section=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
 return new Function('Path2D',section('function nwWorldToScreen(','function nwScreenToWorld(')+section('function nwDrawSettlementBorders(','// Keep one validated numeric input')+section('function nwDrawTradeSigns(','// RT-04')+';return {borders:nwDrawSettlementBorders,signs:nwDrawTradeSigns}')(Path2D)
}
const a=load(process.argv[2]),b=load(process.argv[3])
let tiles=0
function context(){
 const c=createCanvas(480,320)
 c.ownerDocument={createElement(){tiles++;return createCanvas(1,1)}}
 return c.getContext('2d')
}
const ring=(x,y,d)=>[{x,y},{x:x+d,y},{x:x+d,y:y+d},{x,y:y+d}]
const towns=[0,600,-760].map((x,i)=>({kind:'settlement',id:'t'+i,polygons:[{outer:ring(x,-125,240),holes:[ring(x+10,-90,55)]}]}))
const paths=new WeakMap(),allowed=new Set(['t0','t1','t2'])
const old=context(),next=context()
for(const x of [0,10,-180,590,-620,12.5,50]){
 for(const [fn,ctx] of [[a,old],[b,next]]){
  ctx.clearRect(0,0,480,320)
  fn.borders(ctx,towns,allowed,null,null,{x,y:0,zoom:1},480,320,paths)
 }
 const p=old.getImageData(0,0,480,320).data,q=next.getImageData(0,0,480,320).data
 let n=0;for(let i=3;i<p.length;i+=4)if(Math.abs(p[i]-q[i])>8)n++
 assert(n<30,'dashed path mismatch '+x+' '+n)
}
const metrics=new Map()
for(const x of [80,90,99.5,104,110]){
 const rows=[{id:'b',point:{x,y:120},rise:40,text:'Village inn',selected:false}]
 assert.deepEqual(a.signs(old,rows,480,320,[]),b.signs(next,rows,480,320,[],metrics))
}
assert.equal(tiles,1)
const rows=[{id:'b',point:{x:150,y:120},rise:40,text:'Village inn',selected:true}]
b.signs(next,rows,480,320,[],metrics);assert.equal(tiles,2)
next.setTransform(2,0,0,2,0,0)
b.signs(next,rows,480,320,[],metrics);assert.equal(tiles,3)
console.log('PASS offscreen towns entering both edges, dashed rings and holes, fractional shifts, sign reuse, selection and DPI changes')
