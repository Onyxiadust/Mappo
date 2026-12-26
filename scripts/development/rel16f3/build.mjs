import {html as previous} from '../rel16style/build.mjs';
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
patch('function drawParcelYards(',source('fences')+'\nfunction drawParcelYards(');
patch('data={source,project,gardens,plants:surveyParcelYards(plan,project,existing,gardens)};',`const fences=[];
  data={source,project,gardens,fences,plants:surveyParcelYards(plan,project,existing,gardens,fences)};`);
patch('for(const garden of data.gardens)', 'drawParcelFences(ctx,data.fences,view);\n for(const garden of data.gardens)');
patch('function surveyParcelYards(plan,project,existing=[],gardens=null){','function surveyParcelYards(plan,project,existing=[],gardens=null,fences=null){');
patch('for(const e of [...plan.roads,...plan.paths]){\n  if(!e.points?.length)continue;\n  const pad=', 'const accessPaths=new Set(plan.paths);\n for(const e of [...plan.roads,...plan.paths]){\n  if(!e.points?.length)continue;\n  const pad=');
patch('add(nwEstateBounds(e.points,m),pad,{line:e.points,pad});','add(nwEstateBounds(e.points,m),pad,{line:e.points,pad,access:accessPaths.has(e)});');
patch('for(const p of existing)occupy(p);\n for(const lot of lots){',`for(const p of existing)occupy(p);
 // Finish planting before considering any boundaries.
 for(const boundary of fences?[false,true]:[false])for(const lot of lots){`);
patch('if(density<.35&&!decorate)continue;', 'if(boundary?roll("enclose")>.68:density<.35&&!decorate)continue;');
patch('  for(let j=0;j<limit;j++){\n   const tree=',`  if(boundary){
   if(!obstacles.some(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
   const runs=fitParcelFences(ring,lot.id,roll,obstacles,vacant,clear);
   for(const run of runs){
    fences.push(run);
    add(nwEstateBounds([run.a,run.b],m),.66,{line:[run.a,run.b],pad:.66});
   }
   continue;
  }
  for(let j=0;j<limit;j++){
   const tree=`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
