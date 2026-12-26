// Exercise the standalone's actual transition code on small, known coordinate
// fixtures. Immutable replacement of plan matches the editor's edit contract.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}})
const source=fs.readFileSync(process.env.RRS_CANDIDATE||'MappoStudio-RDA-20.html','utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
const {r20Field,r20Paint,detail}=new Function(source+';return {r20Field,r20Paint,detail:n=>vergeDensity=n}')()
const ring=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]
const area=(kind,id,outer,holes=[])=>({kind,id,polygons:[{outer,holes}]})
const lake={...area('waterBody','lake1',ring(-28,-17,48,9),[ring(-13,-15,11,5)]),waterKind:'lake'}
const cliff={...area('terrainBand','ledge',ring(-37,9,71,12)),riseMm:7100,slopePercent:100}
const house=area('building','b',ring(-16,0,7,8))
const parcel=area('parcel','q',ring(-19,-2,13,10))
const road=(id,x,y,u,v)=>({id,width:4,points:[{x,y},{x:u,y:v}]})
const shape={areas:[lake,cliff,house,parcel],roads:[road('a',-34,-5,4,-5),road('b',4,-5,4,10),road('c',4,-5,25,7)],paths:[road('d',-11,-5,-11,0)]}
const woods={plots:new Map([['grove',{trees:[{x:19,y:3,radius:1.5,appearance:{key:'oak'}}]}]])}
const field=r20Field(shape,undefined,woods)
assert.equal(field,r20Field(shape,undefined,woods))
const regions=new Set()
for(let i=-2;i<=1;i++)for(let j=-1;j<1;j++)for(const q of field.tile(i,j,true)??[]){
 assert(!(q.x>-19&&q.x< -6&&q.y>-2&&q.y<8))
 if(q.rock<5&&q.foot&&q.y<9)regions.add('lower cliff')
 if(q.rock<5&&!q.foot&&q.y>9)regions.add('upper terrace')
 if(q.x>-13&&q.x< -2&&q.y>-15&&q.y< -10&&q.shore)regions.add('island')
 if(q.fork<6)regions.add('junction')
 if(q.yard<6)regions.add('yard')
 if(q.shore?.wetland)regions.add('wet bank')
}
assert.equal(regions.size,6)
console.log('PASS',...regions,'and empty parcel interiors')
const hash=a=>require('node:crypto').createHash('sha256').update(a).digest('hex')
function image(plan,zoom=8,x=0,amount=88,drop=16){
 const c=createCanvas(488,350);c.ownerDocument=document
 r20Paint(c.getContext('2d'),plan,{width:488,height:350,camera:{x,y:0,zoom}},null,woods,amount,new Map(drop?[['ledge',drop]]:[]))
 return hash(c.data())
}
const refs=image(shape),off=image(shape,8,0,0)
assert.notEqual(off,refs)
assert.equal(image(shape),refs)
assert.notEqual(image(shape,8,0,88,0),refs)
assert.equal(image(shape),refs)
for(const [z,x] of [[8,-29],[8,35],[2.7,1],[7,0],[12,-3],[20,3],[8,0]]){
 assert.equal(image(shape,z,x),image({...shape},z,x))
}
detail(0);assert.notEqual(image(shape),refs);assert.notEqual(image(shape),off);detail(100)
assert.equal(image(shape),refs)
for(const edit of [{roads:shape.roads.slice(1)},{paths:[]},{areas:shape.areas.slice(1)},{areas:shape.areas.filter(a=>a!==cliff)},{areas:shape.areas.filter(a=>a!==parcel)}]){
 assert.notEqual(image({...shape,...edit}),refs)
 assert.equal(image(shape),refs)
}
console.log('PASS pan, zoom, projection, coverage off, detail off, edit and restore roads, entrances, water, terrain and parcels, fresh vs reused field')
