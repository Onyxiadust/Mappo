import {html as previous} from '../rda03a/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const streetSizes={',src('catalog')+'\nconst streetSizes={...dailyField(1),');
patch('const streetNames={','const streetNames={...dailyField(0),');
patch(" const round=['fountain','lantern','urn']",src('draw')+" const round=['fountain','lantern','urn']");
patch("const styles=o.kind==='stall'?3:","const styles=Object.hasOwn(dailyDefs,o.kind)?dailyDefs[o.kind][3].length:o.kind==='stall'?3:");
patch("  ['notice','Noticeboard','A roofed board with pinned notices.']]]",`  ['notice','Noticeboard','A roofed board with pinned notices.'],
  ...Object.entries(dailyDefs).map(([key,a])=>[key,a[0],a[4]])]]`);
patch('const decorStyles={lantern:', 'const decorStyles={...dailyField(3),lantern:');
patch('const decorAliases={bench:',"const decorAliases={dining:'outdoor dining',chair:'outdoor dining chairs seating',stool:'outdoor dining stools seating',picnic:'outdoor dining',barrow:'workshop yard',toolrack:'workshop yard tools',oven:'workshop yard bakery',coop:'backyard shelters poultry',privy:'backyard shelters toilet',kennel:'backyard shelters kennel',fishnet:'goods in the sun fish nets',rug:'goods in the sun carpet',hideframe:'goods in the sun drying leather',bench:");
patch("if(kind==='bench'||kind==='stall'||kind==='lantern')r.variant=style;", "if(Object.hasOwn(dailyDefs,kind)||kind==='bench'||kind==='stall'||kind==='lantern')r.variant=style;");
patch("Street furniture, market stalls and yard supplies.","Furniture, market stalls, tools and backyard shelters.");
patch('  <div data-lamp hidden',`  <label data-daily style="display:none">Style<select aria-label="Decoration style" style="font:inherit;color:#164940;border:1px solid #99b9ad;border-radius:7px;background:white;padding:6px"></select></label>
  <div data-lamp hidden`);
patch('  const lampPicker=',`  const dailyPicker=panel.querySelector('[data-daily] select');
  dailyPicker.addEventListener('change',()=>{
   if(!selected||!Object.hasOwn(dailyDefs,selected.r.kind)||drag)return;
   draft={...selected.r,variant:+dailyPicker.value};save('edit');
  });
  const lampPicker=`);
patch("   panel.querySelector('[data-lamp]').hidden=",`   const daily=Object.hasOwn(dailyDefs,r.kind);
   panel.querySelector('[data-daily]').style.display=daily?'grid':'none';
   if(daily){
    dailyPicker.innerHTML=dailyDefs[r.kind][3].map((label,i)=>'<option value="'+i+'">'+label+'</option>').join('');
    dailyPicker.value=String(r.variant);
   }
   panel.querySelector('[data-lamp]').hidden=`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
