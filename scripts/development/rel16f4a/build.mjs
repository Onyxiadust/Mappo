import {html as previous} from '../rel16f3/build.mjs';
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
patch('nwCanvasFreeze(NW_CANVAS_SCHEMA);',source('schema')+'\nnwCanvasFreeze(NW_CANVAS_SCHEMA);');
patch('function nwCanvasTarget(e,settings){','function nwCanvasTarget(e,settings){\n if(settings.yard)validateYard(e,settings.yard);');
const old=html.slice(html.indexOf('function drawParcelYards('),html.indexOf('function surveyParcelYards('));
patch(old,source('yard')+'\n');
patch('drawParcelYards(target,scene.plan,scene.project,scene.scatter,data.instances,view);','drawParcelYards(target,scene.plan,scene.project,scene.scatter,data.instances,view,scene.appearance,yardUI);');
patch('function nwRenderPresentation(ctx,{scene,view},{selected=null','function nwRenderPresentation(ctx,{scene,view},{yardUI=null,selected=null');
patch('const roofStats=nwRenderPresentation(ctx,nwComposePresentation(scene,','yardUI.begin(view);\n  const roofStats=nwRenderPresentation(ctx,nwComposePresentation(scene,');
patch('}),{overview,contrastOutlines:!workbench.fullControls','}),{yardUI,overview,contrastOutlines:!workbench.fullControls');
patch('  if(adaptive&&restoring)budget.rememberFull','  yardUI.finish();\n  if(adaptive&&restoring)budget.rememberFull');
patch(' const placement=nwLivePlacement(doc,canvas,queuePaint);',source('editor')+'\n const placement=nwLivePlacement(doc,canvas,queuePaint);');
patch("  if(e.button===0&&vertexMode()!=='off'&&vertexGuide){","  if(yardUI.down(e,start))return;\n  if(e.button===0&&vertexMode()!=='off'&&vertexGuide){");
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
