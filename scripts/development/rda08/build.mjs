import {html as previous} from '../rda07/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const dailyDefs={...civicDefs,',src('defs')+'\nconst dailyDefs={...civicDefs,...royalDefs,');
patch(' if(Object.hasOwn(tradeDefs,k)){',src('paint')+' if(Object.hasOwn(tradeDefs,k)){');
patch('const farmPlants=[','const farmPlants=[...royalPlants,');
// The plant catalogue is initialized before daily objects.
const plants=html.match(/const royalPlants=\[.*?\];/)[0];
patch(plants,'');patch('const farmPlants=',plants+'\nconst farmPlants=');
patch("const decorAliases={",`const decorAliases={...Object.fromEntries(Object.keys(royalDefs).map((k,i)=>[k,'royal religious '+(i<7?'court palace':i<12?'palace gardens':i<18?'prayer garden':'chapel grounds cemetery graveyard')])) ,`);
patch("const festivalKind=k=>","const festivalKind=k=>royalCloth(k)||");
patch(" if(r.fabric)return r.fabric;"," if(r.fabric)return r.fabric;\n if(royalCloth(r.kind))return ['#8d2730'];");
patch("o.kind==='dyevat'?1:flagKind", "royalCloth(o.kind)||o.kind==='dyevat'?1:flagKind");
patch("const linearDecor=new Set([","const linearDecor=new Set(['colonnade','gravestone',");
patch("const cargoLine=k=>","const cargoLine=k=>royalRow(k)||");
html=html.replaceAll("['lantern','bollard','crate','cask']","['lantern','bollard','crate','cask','colonnade','gravestone']");
patch("cell=gap*1.5,grid", "cell=gap*(kind==='gravestone'?2.2:1.5),grid");
patch("const square=kind==='crate';","const square=kind!=='cask',ratio=streetSizes[kind][1]/d;");
patch('  const reach=gap*(1+Math.abs(Math.cos(a-b))+Math.abs(Math.sin(a-b)))/2;',`  const cos=Math.abs(Math.cos(a-b)),sin=Math.abs(Math.sin(a-b));
  const along=gap*(1+cos+ratio*sin)/2,across=gap*(ratio*(1+cos)+sin)/2;`);
patch('if(Math.max(Math.abs(dx*u+dy*v),Math.abs(dy*u-dx*v))>=reach)', 'if(Math.abs(dx*u+dy*v)>=along||Math.abs(dy*u-dx*v)>=across)');
patch('square?1.32:1.12',"kind==='colonnade'?2.82:kind==='gravestone'?1.68:square?1.32:1.12");
patch("if((r.kind==='crate'?Math.max(Math.abs(x*u+y*v),Math.abs(y*u-x*v)):Math.hypot(x,y))<=d*r.scale/2+tol)found=true;",`if(r.kind==='cask'?Math.hypot(x,y)<=d*r.scale/2+tol:Math.abs(x*u+y*v)<=d*r.scale/2+tol&&Math.abs(y*u-x*v)<=streetSizes[r.kind][1]*r.scale/2+tol)found=true;`);
patch("const farmDepth=r=>r.kind==='cropbed'?", "const farmDepth=r=>adjustableBed(r.kind)?");
patch("const margin=(kind==='cropbed'?", "const margin=(adjustableBed(kind)?");
patch("if(o.kind==='cropbed'?(o.size","if(adjustableBed(o.kind)?(o.size");
patch("o.kind!=='cropbed'&&o.size","!adjustableBed(o.kind)&&o.size");
patch(" if(kind==='cropbed')r.depth=2;", " if(adjustableBed(kind))r.depth=lifeSizes[kind][1];");
patch("if(selected?.r.kind!=='cropbed'||drag)", "if(!adjustableBed(selected?.r.kind)||drag)");
patch("panel.querySelector('[data-bed]').hidden=r.kind!=='cropbed';",`panel.querySelector('[data-bed]').hidden=!adjustableBed(r.kind);
   if(size.parentElement)size.parentElement.style.display=adjustableBed(r.kind)?'none':'';`);
patch("if(r.kind==='cropbed')beds.forEach","if(adjustableBed(r.kind))beds.forEach");
patch('farmPlants.map(k=>[k,farmDefs[k][0],farmDefs[k][4]])','farmPlants.map(k=>[k,dailyDefs[k][0],dailyDefs[k][4]])');
patch(' data={lots,items,project,source,appearance};',` // Keep the original indices for map edits. Pick figures before their bases.
 if(items.some(i=>royalBase(i.r.kind)))items.sort((a,b)=>Number(royalBase(b.r.kind))-Number(royalBase(a.r.kind)));
 data={lots,items,project,source,appearance};`);
patch(' drawParcelFences(ctx,fences,view);',` for(const item of items)if(item.life&&royalBase(item.r.kind))drawLife(ctx,item,view);
 drawParcelFences(ctx,fences,view);`);
patch('for(const item of items)if(item.life)drawLife(ctx,item,view);','for(const item of items)if(item.life&&!royalBase(item.r.kind))drawLife(ctx,item,view);');
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
