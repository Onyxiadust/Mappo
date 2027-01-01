import {html as previous} from '../rel16trees/build.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
import {readFileSync} from 'node:fs';
patch('function drawParcelYards(ctx,plan,project,source,existing,view){',readFileSync(new URL('./gardens.js',import.meta.url),'utf8')+'\nfunction drawParcelYards(ctx,plan,project,source,existing,view){');
patch('data={source,project,plants:surveyParcelYards(plan,project,existing)};',`const gardens=[];
  data={source,project,gardens,plants:surveyParcelYards(plan,project,existing,gardens)};`);
patch(' if(data.plants.length)nwDrawScatterInstances',` for(const garden of data.gardens)drawParcelGarden(ctx,garden,view);
 if(data.plants.length)nwDrawScatterInstances`);
patch('function surveyParcelYards(plan,project,existing=[]){','function surveyParcelYards(plan,project,existing=[],gardens=null){');
patch("const density=roll('density');\n  if(density<.35)continue;",`const density=roll('density'),decorate=gardens&&roll('bloom')<.58;
  if(density<.35&&!decorate)continue;`);
patch('const local=[],limit=density<.7?1:density<.9?3:5;', 'const local=[],limit=density<.35?0:density<.7?1:density<.9?3:5;');
const checks=html.slice(html.indexOf('     if(!clear(p,ring,radius+.18'),html.indexOf('     // Place smaller shrubs'));
patch(checks,'     if(!vacant(p,radius))continue;\n');
patch('  for(let j=0;j<limit;j++){\n   const tree=',`  function vacant(p,radius){
${checks.replaceAll('continue;','return false;')}   return true;
  }
  for(let j=0;j<limit;j++){
   const tree=`);
patch('   local.push(plant);plants.push(plant);occupy(plant);\n  }',`   local.push(plant);plants.push(plant);occupy(plant);
  }
  if(decorate&&local.length<4){
   const garden=fitParcelGarden(lot,seed,roll,vacant);
   if(garden){
    gardens.push(garden);
    for(const sample of garden.samples)occupy(sample);
   }
  }`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
