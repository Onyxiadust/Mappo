import {html as previous} from '../rda09/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const dailyDefs={...civicDefs,',src('defs')+'\nconst dailyDefs={...civicDefs,...wildDefs,');
patch(' if(Object.hasOwn(fortDefs,k)){',src('paint')+' if(Object.hasOwn(fortDefs,k)){');
patch('const farmPlants=[',"const farmPlants=['windfall','stump','mushrooms','fern','leaflitter','rushes','cattails','shorestones','flotsam','outcrop','scree','grit','denhole',");
patch('const defenses=Object.keys(fortDefs).slice(0,9);',"const defenses=[...Object.keys(fortDefs).slice(0,9),'ruins'];");
patch('const decorAliases={',`const decorAliases={...Object.fromEntries(Object.keys(wildDefs).map((k,i)=>[k,'wilderness natural features '+(i<5?'woodland floor forest':i<9?'pond edge water bank':i<15?'rocky hollow': 'abandoned camp')+' '+({grit:'pebbles',outcrop:'rock',windfall:'log trunk',flotsam:'branch',ribs:'skeleton',antlers:'bones',ruins:'ruins wall rubble',denhole:'den hole'}[k]??'')])) ,`);
patch('const linearDecor=new Set([','const linearDecor=new Set([...wildLines,');
patch('const isBorder=k=>','const isBorder=k=>wildLine(k)||');
html=html.replaceAll('fortWall(kind)||farmLine(kind)','wildLine(kind)||fortWall(kind)||farmLine(kind)');
patch('if(linear&&(fortWall(kind)','if(linear&&(wildLine(kind)||fortWall(kind)');
patch(' if(fortWall(kind))return paintFort',' if(wildLine(kind))return wildStrip(ctx,kind,chain,view,scale,variant,wall);\n if(fortWall(kind))return paintFort');
patch(' if(fortWall(kind)||cargoLine(kind)'," if(kind==='ruins'&&prior.deterioration!==undefined)r.deterioration=prior.deterioration;\n if(wildLine(kind)||fortWall(kind)||cargoLine(kind)");
patch(' depth:yardNumber(1,10),',' density:yardNumber(0,100),deterioration:yardNumber(0,100),depth:yardNumber(1,10),');
patch("  if(farmLine(o.kind)&&",`  for(const opt of ['density','deterioration'])if(Object.hasOwn(o,opt)&&(opt!==wildControl(o.kind)||!Number.isInteger(o[opt])))nwCanvasFail('Check the decoration slider.');
  if((wildLine(o.kind)||farmLine(o.kind))&&`);
patch('  <div data-bed hidden',`  <label data-wild style="display:none"><span data-wild-name></span><output></output><input type="range" min="0" max="100" step="1"></label>
  <div data-bed hidden`);
patch('  const dailyPicker=',`  const amount=panel.querySelector('[data-wild] input'),amountLabel=panel.querySelector('[data-wild] output');
  amount.addEventListener('input',()=>{
   const key=wildControl(selected?.r.kind);
   if(!key||drag)return;
   draft={...selected.r,[key]:+amount.value};amountLabel.textContent=amount.value+'%';queuePaint();
  });
  amount.addEventListener('change',()=>{if(draft&&wildControl(selected?.r.kind))save('edit')});
  const dailyPicker=`);
patch('   const daily=Object.hasOwn(dailyDefs,r.kind);',`   const key=wildControl(r.kind);
   panel.querySelector('[data-wild]').style.display=key?'grid':'none';
   if(key){
    panel.querySelector('[data-wild-name]').textContent=key==='density'?'Density':'Deterioration';
    amount.value=r[key]??(key==='density'?55:45);amountLabel.textContent=amount.value+'%';
   }
   const daily=Object.hasOwn(dailyDefs,r.kind);`);
patch('   if(i.line&&fortWall(r.kind)){','   if(i.line&&wildLine(r.kind))return closestEdge(p,i.points,r.closed).d<=.59*r.scale+tol;\n   if(i.line&&fortWall(r.kind)){');
patch("const royalBase=k=>[","const royalBase=k=>['grit','leaflitter',");
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
