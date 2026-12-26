const fs=require('node:fs'),assert=require('node:assert/strict')
function labels(v){
 const s=fs.readFileSync(v,'utf8')
 const section=(from,to)=>s.slice(s.indexOf(from),s.indexOf(to,s.indexOf(from)))
 const code=section('function nwWorldToScreen(','function nwScreenToWorld(')+section(' let labelSource=null,buildingLabels=new Map()',' function layerPlan(plan)')
 return new Function('let camera,review,selectedId;const el=()=>({checked:true});function nwDrawTradeSigns(ctx,rows,w,h,roofs){return {rows,roofs}};'+code+
 ';return (view,plan,c,live,r,id)=>{camera=c;review=r;selectedId=id;drawBuildingLabels({},view,plan,live,1280,717);return visibleSigns}')()
}
const old=labels(process.argv[2]),next=labels(process.argv[3])
const area=(id,x,y)=>({kind:'building',id,polygons:[{outer:[{x,y},{x:x+10,y},{x:x+3,y:y+12}]}]})
const plan={areas:[area('a',0,0),area('b',30,30),area('c',-20,-40),area('d',-140,4),{kind:'parcel',id:'lot'}]}
const view={plan,document:{project:{world:{entities:['a','b','c'].map(id=>({kind:'building',id,payload:{label:'house '+id}}))}}}}
let n=0
for(const zoom of [1,8,16])for(const x of [0,8,-140,20]){
 const c={zoom,x,y:0}
 for(const [p,l,r,id] of [[plan],[plan,null,null,'b'],[{areas:plan.areas.slice(0,1)}],[{areas:plan.areas.slice(1)},{areas:[area('a',x+10,4)]}],[plan,null,{intent:{operation:'building-label',targetId:'b',label:'Inn'}}],[plan]]){
  assert.deepEqual(next(view,p,c,l,r,id),old(view,p,c,l,r,id));n++
 }
}
console.log('PASS',n,'matched sign anchors, roof exclusion bounds, selection, filters, live moves and label review')
function signs(v){
 const s=fs.readFileSync(v,'utf8')
 const start=s.indexOf('function nwDrawTradeSigns(')
 return new Function(s.slice(start,s.indexOf('// RT-04',start))+';return nwDrawTradeSigns')()
}
let count=0
const ctx=new Proxy({measureText(t){count++;return {width:Array.from(t).length*9}}},{get:(o,k)=>o[k]||(()=>{})})
const before=signs(process.argv[2]),after=signs(process.argv[3]),metrics=new Map()
for(const width of [1280,210,600]){
 for(const shift of [0,1,30,-12]){
  const rows=['Inn','🐦 The falcon and the remarkably long village sign','Inn'].map((text,i)=>({id:'b'+i,text,rise:40,point:{x:120+i*120+shift,y:100+30*i}}))
  const expected=before(ctx,rows,width,720)
  count=0
  assert.deepEqual(after(ctx,rows,width,720,[],metrics),expected)
  if(shift)assert.equal(count,0)
 }
}
console.log('PASS sign truncation, Unicode, width invalidation and no repeated measurement')
