import {html as previous} from '../rda02a/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const art=readFileSync(new URL('./street.js',import.meta.url),'utf8');
patch('const lifeSizes={',art+'\nconst lifeSizes={...streetSizes,');
patch('const yardNames={','const yardNames={...streetNames,');
patch(' if(Object.hasOwn(gardenSizes,kind))return gardenObject',` if(Object.hasOwn(streetSizes,kind))return streetPaint(c,kind,o.r.variant,x,y,z,turn);
 if(Object.hasOwn(gardenSizes,kind))return gardenObject`);
patch('const linearDecor=new Set([...blooms,',"const linearDecor=new Set([...blooms,'lantern',");
patch('const isBorder=k=>blooms.includes(k)',"const isBorder=k=>k==='lantern'||blooms.includes(k)");
patch(' if(!points.length||z<.65)return;',` if(!points.length||z<.65)return;
 if(kind==='lantern'){
  walkLanterns(points,loop,scale,p=>{
   const q=nwWorldToScreen(p,camera,width,height),pad=z*scale;
   if(q.x>=-pad&&q.x<=width+pad&&q.y>=-pad&&q.y<=height+pad)
    streetPaint(ctx,kind,0,q.x,q.y,pad,0);
  });
  return;
 }`);
patch('  if(!gateOK(o))',`  if(Object.hasOwn(streetSizes,o.kind)){
   const styles=o.kind==='stall'?3:o.kind==='bench'?2:0;
   if(styles?(!Number.isInteger(o.variant)||o.variant<0||o.variant>=styles):Object.hasOwn(o,'variant'))nwCanvasFail('Invalid street decoration style.');
  }
  if(!gateOK(o))`);
patch("  ['cart','Work yard','A handcart, crates and a barrel.']]]",`  ['cart','Work yard','A handcart, crates and a barrel.'],
  ['bench','Bench','Wood or stone seating for streets and squares.'],
  ['lantern','Street lantern','Place one lamp or draw an evenly spaced row.'],
  ['signpost','Signpost','A wooden direction marker for a junction.'],
  ['fountain','Stone fountain','A round stone basin with a central water jet.'],
  ['urn','Flower urn','A terracotta planter with flowers.'],
  ['stall','Market stall','A striped awning with produce, cloth or bread.'],
  ['hitch','Hitching rail','A timber rail with iron rings for horses.'],
  ['trough','Water trough','A stone drinking trough for animals.'],
  ['notice','Noticeboard','A roofed board with pinned notices.']]]`);
patch('Wells, barrels, laundry and work yard supplies.','Street furniture, market stalls and yard supplies.');
patch('const decorStyles={',"const decorStyles={bench:['Wood','Stone'],stall:['Produce','Cloth','Bread'],");
patch('const decorAliases={',"const decorAliases={bench:'benches seating',lantern:'streetlight street lights lamppost',signpost:'sign post arrows',fountain:'plaza square',stall:'market vendor shop fabric fruit',hitch:'horse inn stable',notice:'notice board inn',");
patch(' const r=decorRecord(kind,x,y,turn);',` const r=decorRecord(kind,x,y,turn);
 if(kind==='bench'||kind==='stall')r.variant=style;`);
patch(' const span=item.line?',` const span=Object.hasOwn(streetSizes,kind)?Math.max(r.size*.78,streetSizes[kind][1]*1.34):item.line?`);
patch("linear?'Draw '+name.toLowerCase():name","kind==='lantern'?'Draw lantern row':linear?'Draw '+name.toLowerCase():name");
patch("button(blooms.includes(kind)?'Place one clump'", "button(kind==='lantern'?'Place one lantern':blooms.includes(kind)?'Place one clump'");
patch(",'Place a short, ready-made section.');",",kind==='lantern'?'Place a single street lantern.':'Place a short, ready-made section.');");
patch('lineButtons.hidden=!selected||!linearDecor.has(selected.r.kind);',"lineButtons.hidden=!selected||!linearDecor.has(selected.r.kind)||selected.r.kind==='lantern'&&!selected.line;");
patch('if(linearDecor.has(selected.r.kind)&&!e.ctrlKey',"if(linearDecor.has(selected.r.kind)&&(selected.r.kind!=='lantern'||selected.line)&&!e.ctrlKey");
patch('   if(i.plant)return Math.hypot(dx,dy)',`   if(i.line&&r.kind==='lantern'){
    let found=false;
    walkLanterns(i.points,r.closed,r.scale,q=>{if(lineDistance(q,p)<=.47*r.scale+tol)found=true});
    return found;
   }
   if(i.plant)return Math.hypot(dx,dy)`);
patch('every(word=>terms.includes(word))',"every(word=>terms.split(' ').some(token=>token.startsWith(word)))");
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
