import {html as previous} from '../rel16f4a/build.mjs';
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
patch("const yardNames={oak:",source('life')+"\nconst yardNames={firewood:'Firewood',laundry:'Clothesline',well:'Garden well',cart:'Work yard',oak:");
patch("if(['oak','shrub','potager'].includes(o.kind)?", "if(Object.hasOwn(lifeSizes,o.kind)?n!==0||o.size!==lifeSizes[o.kind][0]:['oak','shrub','potager'].includes(o.kind)?");
patch("if(['oak','shrub'].includes(r.kind)){","if(Object.hasOwn(lifeSizes,r.kind))item.life=true;\n else if(['oak','shrub'].includes(r.kind)){");
patch('const gardens=[],fences=[],plants=surveyParcelYards(plan,project,existing,gardens,fences);','const gardens=[],fences=[],life=[];');
patch(' for(const o of [...fences,...gardens,...plants]){',` const plants=surveyParcelYards(plan,project,existing,gardens,fences,life,lots);
 for(const o of [...fences,...gardens,...plants,...life]){`);
patch('if(i.plant)plants.push(i.plant);','if(i.life)continue;\n  if(i.plant)plants.push(i.plant);');
patch(' if(plants.length)nwDrawScatterInstances(ctx,plants,project,view);',' for(const item of items)if(item.life)drawLife(ctx,item,view);\n if(plants.length)nwDrawScatterInstances(ctx,plants,project,view);');
patch('existing=[],gardens=null,fences=null){','existing=[],gardens=null,fences=null,life=null,owners=null){');
patch("rim,house:e.kind==='building'","rim,buildingId:e.id,house:e.kind==='building'");
patch(' for(const boundary of fences?[false,true]:[false])for(const lot of lots){',` const labels=life?new Map((project?.world?.entities??[]).filter(e=>e.kind==='building'&&e.payload?.label).map(e=>[e.id,e.payload.label])):null;
 for(const boundary of life?[false,true,'life']:fences?[false,true]:[false]){
 if(boundary==='life'){
  for(const f of fences)for(const p of f.leaves??[])occupy({...p,radius:.33});
  for(const [id,owner] of owners)if(owner.saved)for(const r of owner.rows){
   const o=yardObject(id,owner.anchor,r,0);
   if(o.fence||o.garden?.path){
    const line=o.fence?[o.fence.a,o.fence.b]:o.points,pad=o.fence?.66:.6*r.scale;
    add(nwEstateBounds(line,m),pad,{line,pad});
    for(const p of o.fence?.leaves??[])occupy({...p,radius:.33});
   }else occupy({x:o.x,y:o.y,radius:r.size*r.scale*(o.plant?1:.72)});
  }
 }
 for(const lot of lots){`);
patch('if(boundary?roll("enclose")>.68:density<.35&&!decorate)continue;',`if(boundary==='life'?owners.get(lot.id)?.saved:boundary?roll("enclose")>.68:density<.35&&!decorate)continue;`);
patch('  if(boundary){\n   if(!obstacles.some',`  if(boundary==='life'){
   const home=obstacles.find(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside');
   if(home){
    const detail=fitLife(lot,home,labels.get(home.buildingId)??'',roll,vacant);
    if(detail){life.push(detail);for(const p of detail.samples)occupy(p);}
   }
   continue;
  }
  if(boundary){
   if(!obstacles.some`);
patch(' }\n return plants;\n}\n\n// A small, bounded atlas',' }\n }\n return plants;\n}\n\n// A small, bounded atlas');
patch('return Math.max(Math.abs(dx*c+dy*s),Math.abs(dy*c-dx*s))<=r.size*r.scale/2+tol;',`return Math.abs(dx*c+dy*s)<=r.size*r.scale/2+tol&&Math.abs(dy*c-dx*s)<=(i.life?lifeSizes[r.kind][1]:r.size)*r.scale/2+tol;`);
patch('ctx.rect(-rad-3,-rad-3,2*rad+6,2*rad+6);','const half=item.life?rad*lifeSizes[r.kind][1]/r.size:rad;ctx.rect(-rad-3,-half-3,2*rad+6,2*half+6);');
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
