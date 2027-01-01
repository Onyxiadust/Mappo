import {html as previous} from '../rda10/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('NW_CANVAS_SCHEMA.properties.decorations=',`NW_CANVAS_SCHEMA.properties.decorationDensity=yardNumber(0,100);
NW_CANVAS_SCHEMA.properties.landscapeEdited={type:'boolean'};
NW_CANVAS_SCHEMA.properties.decorations=`);
patch('return !s.decorations?.length&&','return s.decorationDensity===undefined&&!s.landscapeEdited&&!s.decorations?.length&&');
patch(' if(s.decorations)validateDecorations',` if(s.decorationDensity!==undefined&&!Number.isInteger(s.decorationDensity))nwCanvasFail('Choose a whole decoration density.');
 if(s.decorations)validateDecorations`);
patch('if(JSON.stringify(a.decorations??[])!==','if(a.decorationDensity!==b.decorationDensity||a.landscapeEdited!==b.landscapeEdited||JSON.stringify(a.decorations??[])!==');
patch('rows:appearance?.decorations??[],saved:true','rows:[...(appearance?.decorations??[])],saved:true');
patch('  if(rows.length)state.decorations','  if(state.decorationDensity!==undefined)state.landscapeEdited=true;\n  if(rows.length)state.decorations');
patch('surveyParcelYards(plan,project,existing,gardens,fences,life,lots);','surveyParcelYards(plan,project,existing,gardens,fences,life,lots,appearance);');
patch('life=null,owners=null){',`life=null,owners=null,appearance=null){
 const rate=appearance?.decorationDensity===undefined?null:appearance.decorationDensity/100;
 if(rate===0)return [];`);
patch(" if(!lots.length||!plan.areas.some(e=>e.kind==='building'))return plants;"," if(!rate&&(!lots.length||!plan.areas.some(e=>e.kind==='building')))return plants;");
patch(' // Finish planting before considering any boundaries.',src('extra')+`
 if(rate){
  for(const [id,lot] of owners)if(lot.saved)for(const r of lot.rows){
   const o=yardObject(id,lot.anchor,r,0);
   if(o.points.length){
    const pad=r.scale*(lifeSizes[r.kind]?.[1]??1);
    add(nwEstateBounds(o.points,m),pad,{line:lineEdges(o.points,r.closed),pad});
   }else occupy({x:o.x,y:o.y,radius:r.scale*(o.plant?r.size:Math.hypot(r.size,r.depth??lifeSizes[r.kind]?.[1]??r.size)/2)});
  }
 }
 // Finish planting before considering any boundaries.`);
patch("for(const boundary of life?[false,true,'life']", "for(const boundary of rate?[false,true,'details']:life?[false,true,'life']");
patch(" if(boundary==='life'){\n  for(const f", " if(boundary==='life'||boundary==='details'){\n  for(const f");
patch("  if(boundary==='life'?owners",`  if(rate&&(owners.get(lot.id)?.saved||roll('populate')>Math.min(1,rate*1.55)))continue;
  if(boundary==='life'?owners`);
patch("  if(boundary==='life'){\n   const home=",`  if(boundary==='details'){
   const homes=obstacles.filter(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside');
   const home=homes[0];
   if(home)fitGroup(lot,home,homes.map(o=>labels.get(o.buildingId)??'').join(' '),roll,vacant);
   continue;
  }
  if(boundary==='life'){
   const home=`);
patch(' return plants;\n}\n\n// A small, bounded atlas',' if(rate)outside();\n return plants;\n}\n\n// A small, bounded atlas');
patch("function nwDrawStudioScene(scene,ctx,camera,w,h,mode){",`function decoratedWorld(bytes,decorationDensity){
 const doc=JSON.parse(new TextDecoder().decode(bytes));
 doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity};
 return nwEncodeNativeDocument(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
}
const decorationPreview=new WeakMap();
function nwDrawStudioScene(scene,ctx,camera,w,h,mode,density=70){`);
patch('  drawParcelYards(target,scene.plan,wild?.project,scene.forestDrafts??wild,wild?.instances??[],view);',`  let entry=decorationPreview.get(scene);
  if(!entry||entry.density!==density){
   const doc=scene.bytes&&!wild?.project?JSON.parse(new TextDecoder().decode(scene.bytes)):null;
   entry={density,project:wild?.project??doc?.project,appearance:{...(styled??doc?.canvas),decorationDensity:density}};
   decorationPreview.set(scene,entry);
  }
  drawParcelYards(target,scene.plan,entry.project,scene.forestDrafts??wild,wild?.instances??[],view,entry.appearance);`);
patch('nwStudioOverview(scene,{w,h,mode,camera})','nwStudioOverview(scene,{w,h,mode,camera,density})');
patch("nwDrawStudioScene(scene,image.getContext('2d'),camera,w,h,mode);","nwDrawStudioScene(scene,image.getContext('2d'),camera,w,h,mode,density);");
patch(' let draft=nwEarthPreset(),candidate=', ' let decorationDensity=70;\n let draft=nwEarthPreset(),candidate=');
patch('h:Math.max(1,Math.floor(h*scale)),mode:display.value','h:Math.max(1,Math.floor(h*scale)),mode:display.value,density:decorationDensity');
patch('nwStudioRunner((scene,image,{mode,camera})=>{','nwStudioRunner((scene,image,{mode,camera,density})=>{\n  if(density!==decorationDensity){image.close?.();return}');
patch('  const ready=nwCommitForests(candidate);\n   if(!accept(ready.bytes,','  const ready=nwCommitForests(candidate);\n   if(!accept(decoratedWorld(ready.bytes,decorationDensity),');
patch("message.textContent='Forest changes could not be applied. '","message.textContent='The map could not be opened. '");
patch('fitted(scene,w,h),w,h,display.value);','fitted(scene,w,h),w,h,display.value,decorationDensity);');
patch('nwDrawStudioScene(scene,ctx,camera,w,h,display.value);','nwDrawStudioScene(scene,ctx,camera,w,h,display.value,decorationDensity);');
patch(" const wildOn=check(vegetation,",` const decorLabel=make(nature.panel,'label',null,'Decoration density ');
 const decorValue=make(decorLabel,'output',null,'70%');
 const decorSlider=make(decorLabel,'input','earth-decoration-density');
 decorSlider.type='range';decorSlider.min=0;decorSlider.max=100;decorSlider.step=1;decorSlider.value=decorationDensity;
 decorSlider.title='Adds yard details, trade stalls, farm supplies and shoreline plants wherever they fit. Off keeps hand-placed items.';
 let decorTimer;
 decorSlider.oninput=()=>{
  decorationDensity=Number(decorSlider.value);
  decorValue.textContent=decorationDensity?decorationDensity+'%':'Off';
  releaseFrames();clearTimeout(decorTimer);decorTimer=setTimeout(()=>paint(),110);
 };
 const wildOn=check(vegetation,`);
patch(' "earth-cover":',` "earth-decoration-density":"Adds yard details, market stalls, farm supplies and shoreline plants. Off leaves hand-placed items alone.",
 "earth-cover":`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
