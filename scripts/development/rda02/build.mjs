import {html as previous} from '../rda01c/build.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
import {readFileSync} from 'node:fs';
const source=name=>readFileSync(new URL('./'+name+'.js',import.meta.url),'utf8');
patch('const lifeSizes={',source('art')+'\nconst lifeSizes={...gardenSizes,');
patch(' const ink=\'#4f3525\',light=\'#e4be7c\',dark=\'#815333\',tau=Math.PI*2;',` if(Object.hasOwn(gardenSizes,kind))return gardenObject(c,o,x,y,z);
 const ink='#4f3525',light='#e4be7c',dark='#815333',tau=Math.PI*2;`);
patch("const linearDecor=new Set([","const linearDecor=new Set([...blooms,");
patch("const isBorder=k=>k==='hedge'","const isBorder=k=>blooms.includes(k)||k==='hedge'");
patch('loop,view,scale=1,gates=[]){','loop,view,scale=1,gates=[],variant=1){');
patch('   const n=Math.ceil(length/(4.8*scale)),span=length*z/n;',`   if(blooms.includes(kind)){
    const w=[.58,.78,.95][variant]*z*scale;
    const n=Math.max(1,Math.round(length*z/(w*.62))),step=length*z/n;
    
    for(let i=0;i<n;i++){
     const q=lineLerp(u,v,(i+.5)/n);
     if(q.x<-w||q.y<-w||q.x>width+w||q.y>height+w)continue;
     gardenPaint(ctx,kind,variant,(i+.5)*step,Math.sin(i*35)*w*.055,w,i*2.4);
    }
    ctx.restore();continue;
   }
   const n=Math.ceil(length/(4.8*scale)),span=length*z/n;`);
patch('i.r.scale,i.r.gates);','i.r.scale,i.r.gates,i.r.variant);');
patch('paintDecorLine(ctx,tool.kind,path,s.loop,view);','paintDecorLine(ctx,tool.kind,path,s.loop,view,1,[],tool.style);');
patch('   const r=makeLine(tool.kind,pts,loop,lot.anchor);','   const r=makeLine(tool.kind,pts,loop,lot.anchor,{variant:tool.style});');
patch(' if(prior.gates){',` if(blooms.includes(kind))r.variant=prior.variant??1;
 if(prior.gates){`);
patch('const yardNames={',`const yardNames={apple:'Apple tree',pear:'Pear tree',cherry:'Cherry blossom',spruce:'Blue spruce',birch:'Silver birch',hazel:'Hazel bush',lavender:'Lavender',daisy:'White daisies',rose:'Climbing roses',raised:'Raised bed',herb:'Herb planter',rain:'Rain barrel',`);
patch('  if(!gateOK(o))',`  if((blooms.includes(o.kind)||Object.hasOwn(gardenSizes,o.kind))&&![0,1,2].includes(o.variant))nwCanvasFail('Invalid garden style.');
  if(blooms.includes(o.kind)&&!Object.hasOwn(o,'closed'))nwCanvasFail('Invalid flower border.');
  if(!gateOK(o))`);
patch("  ['cart','Work yard','A handcart, crates and a barrel.']]]",`  ['cart','Work yard','A handcart, crates and a barrel.']]],
 ['Orchard trees',[
  ['apple','Apple tree','Round foliage with small red apples.'],
  ['pear','Pear tree','Golden fruit among olive leaves.'],
  ['cherry','Cherry blossom','Pink spring blossoms on a broad crown.']]],
 ['Woodland edge',[
  ['spruce','Blue spruce','An evergreen tree with tiers of blue-green needles.'],
  ['birch','Silver birch','A light green deciduous tree.'],
  ['hazel','Hazel bush','A compact woodland shrub.']]],
 ['Cottage borders',[
  ['lavender','Lavender','Purple flower spikes for edging paths.'],
  ['daisy','White daisies','Small white flowers with gold centres.'],
  ['rose','Climbing roses','Coral flowers for fence and gate borders.']]],
 ['Kitchen courtyard',[
  ['raised','Raised bed','A timber vegetable bed with rows of crops.'],
  ['herb','Herb planter','Fresh herbs in a terracotta pot.'],
  ['rain','Rain barrel','An oak barrel for collecting water.']]]`);
patch('const decorStyles={',`const decorStyles={
 ...Object.fromEntries(['apple','pear','cherry','spruce','birch','hazel'].map(k=>[k,['Young','Mature','Broad']])),
 ...Object.fromEntries(blooms.map(k=>[k,['Small','Medium','Full']])),
 raised:['Seedlings','Lettuce','Red cabbage'],herb:['Basil','Mint','Rosemary'],rain:['Shallow','Half full','Full'],`);
patch(' const r=decorRecord(kind,x,y,turn);',` const r=decorRecord(kind,x,y,turn);
 if(Object.hasOwn(gardenSizes,kind)){
  r.variant=style;
  if(!['raised','herb','rain'].includes(kind))r.scale=[.72,1,1.23][style];
  return r;
 }
 if(blooms.includes(kind)){
  const span=[.58,.78,.95][style]*.3;
  return {...r,variant:style,closed:false,size:span*2,points:[{x:-span,y:0},{x:span,y:0}]};
 }`);
patch('function decorDraw(ctx,item,view){',`function decorDraw(ctx,item,view){
 if(item.line)return paintDecorLine(ctx,item.r.kind,item.points,item.r.closed,view,item.r.scale,item.r.gates,item.r.variant);`);
patch(' const span=item.plant?',` const span=item.line?1.22:Object.hasOwn(gardenSizes,kind)?r.size*(kind==='raised'?.85:1.43):item.plant?`);
patch('   if(linear&&!decorStyles[kind]){'.trimStart(),`if(linear&&(!decorStyles[kind]||blooms.includes(kind))){`);
patch("button('Place one section',","button(blooms.includes(kind)?'Place one clump':'Place one section',");
patch('const w=Math.max(9,camera.zoom*r.size*(item.plant?1:.5))+4;', 'const w=Math.max(9,camera.zoom*r.scale*r.size*(item.plant?1:item.line?.85:.5))+4;');
patch('const h=item.life?lifeSizes[r.kind][1]*camera.zoom/2+4:', 'const h=item.life?lifeSizes[r.kind][1]*r.scale*camera.zoom/2+4:item.line?w:');
patch("    const item=data.items.findLast(i=>(i.parcelId===freeYard||!layers.locked.has('parcel'))&&hit(i,p));",`    const eligible=i=>i.parcelId===freeYard||!layers.locked.has('parcel');
    let item=data.items.findLast(i=>eligible(i)&&hit(i,p));
    if(item&&Object.hasOwn(gardenSizes,item.r.kind)){
     // Prefer the nearest plant centre where neighbouring crowns overlap.
     let distance=lineDistance(item,p);
     for(const candidate of data.items){
      if(!Object.hasOwn(gardenSizes,candidate.r.kind)||!eligible(candidate))continue;
      const d=lineDistance(candidate,p);
      if(d<distance&&hit(candidate,p)){item=candidate;distance=d;}
     }
    }`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
