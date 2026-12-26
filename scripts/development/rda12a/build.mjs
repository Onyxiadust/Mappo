import {html as previous} from '../rda11/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const decorCategoryLabels=',src('tags')+src('profiles')+'\nconst decorCategoryLabels=');
const start=html.indexOf(' function fitGroup(lot,home,label,roll,vacant){');
const end=html.indexOf(' // Support public-space',start);
assert(start>0&&end>start);
patch(html.slice(start,end),src('fit'));
patch('const accessPaths=new Set(plan.paths);',`const accessPaths=new Set(plan.paths);
 const pathsById=new Map(plan.paths.map(p=>[p.id,p]));
 const context=rate?decorationContext(project,appearance):null;`);
patch('pad,access:accessPaths.has(e)','pad,street:!accessPaths.has(e),access:accessPaths.has(e)');
patch("if(home)fitGroup(lot,home,homes.map(o=>labels.get(o.buildingId)??'').join(' '),roll,vacant);","if(home)fitGroup(lot,homes,roll,vacant,obstacles);");
patch('/farmhouse|barn|granary/i.test(labels.get(o.buildingId))',"context.role(o.buildingId)==='farm'&&!/stable/i.test(labels.get(o.buildingId))");
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const body=html.split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
 new Function(body)();
 writeFileSync(process.argv[2],html);
}
