import {html as previous} from '../rel16f4b/build.mjs';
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
// Manual overlays may cross a boundary. Do not reroll another parcel's
// generated household items when that happens.
const occupied=html.indexOf('  for(const [id,owner] of owners)if(owner.saved)');
assert(occupied>0);
patch(html.slice(occupied,html.indexOf('\n }\n for(const lot of lots)',occupied)), '  // Saved rows replace their own parcel after the deterministic survey.');
patch('if(!doc.canvas.objects.length&&!doc.canvas.regions.length&&!Object.keys(doc.canvas.defaults).length)delete doc.canvas;', 'if(nwCanvasEmpty(doc.canvas))delete doc.canvas;');
patch('if(doc.canvas&&!doc.canvas.objects.length&&!doc.canvas.regions.length&&!Object.keys(doc.canvas.defaults).length)delete doc.canvas;', 'if(doc.canvas&&nwCanvasEmpty(doc.canvas))delete doc.canvas;');
patch('nwCanvasFreeze(NW_CANVAS_SCHEMA);',`NW_CANVAS_SCHEMA.properties.decorations=NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard;
const freeYard='independent:0';
function yardScope(id){return id===freeYard?'decorations':'object:'+id;}
nwCanvasFreeze(NW_CANVAS_SCHEMA);`);
patch("if(e?.kind!=='parcel')nwCanvasFail('Yard objects require a parcel.');","if(e?.kind!=='parcel')nwCanvasFail('Yard objects require a parcel.');\n validateDecorations(items);\n}\nfunction validateDecorations(items){");
patch('function nwCanvasEmpty(s){return !Object.keys(s.defaults).length','function nwCanvasEmpty(s){return !s.decorations?.length&&!Object.keys(s.defaults).length');
patch('const empty=nwCanvasEmpty(s),records=empty?0:1+','if(s.decorations)validateDecorations(s.decorations);\n const empty=nwCanvasEmpty(s),records=empty?0:1+(s.decorations?.length??0)+');
patch('function nwCanvasChanges(before,after){const a=before??nwEmptyCanvas(),b=after??nwEmptyCanvas(),out=[];',`function nwCanvasChanges(before,after){const a=before??nwEmptyCanvas(),b=after??nwEmptyCanvas(),out=[];if(JSON.stringify(a.decorations??[])!==JSON.stringify(b.decorations??[]))out.push('decorations');`);
patch(' const plants=surveyParcelYards(plan,project,existing,gardens,fences,life,lots);',` lots.set(freeYard,{anchor:{x:0,y:0},rows:appearance?.decorations??[],saved:true});
 const plants=surveyParcelYards(plan,project,existing,gardens,fences,life,lots);`);
patch('function yardUpdate(view,id,rows){',`function yardUpdate(view,id,rows){
 if(id===freeYard){
  const state={...(view.document.canvas??nwEmptyCanvas())};
  if(rows.length)state.decorations=rows;else delete state.decorations;
  return state;
 }`);
patch("scopes[0]!=='object:'+id||review.effects.length","scopes[0]!==yardScope(id)||review.effects.length");
patch("||layers.locked.has('parcel')||camera.zoom<.65","||camera.zoom<.65");
patch('const item=data.items.findLast(i=>hit(i,p));',"const item=data.items.findLast(i=>(i.parcelId===freeYard||!layers.locked.has('parcel'))&&hit(i,p));");
patch('function nwMountAddMenu(doc,launch,ready){',source('palette')+'\nfunction nwMountAddMenu(doc,launch,ready){');
patch(' panel.append(hint);\n function position(){',source('menu')+'\n function position(){');
patch('  hint.textContent=help;panel.showModal();','  rootMenu();panel.showModal();');
patch('   begin(view){\n    visible=false;',`   dismiss:close,
   lot:id=>visible?data?.lots.get(id):null,
   reveal(id,index){
    const item=data?.items.find(i=>i.parcelId===id&&i.index===index);
    if(item)select(item);
   },
   begin(view){
    visible=false;`);
patch(' const placement=nwLivePlacement(doc,canvas,queuePaint);',source('placement')+'\n const placement=nwLivePlacement(doc,canvas,queuePaint);');
patch('  yardUI.finish();','  yardUI.finish();decorations.paintGhost();');
patch('  // A second click on a newly selected edge belongs to double-click focus.',`  if(e.button===0&&decorations.place(e,local(e)))return;
  // A second click on a newly selected edge belongs to double-click focus.`);
patch("   el('nw-tool-select').click();","   el('nw-tool-select').click();\n   if(kind.startsWith('decor:')){decorations.start(kind.slice(6));return;}");
patch("   if(plusHit&&!gesture)return 'Click + to add a vertex';","   if(decorations.active())return null;\n   if(plusHit&&!gesture)return 'Click + to add a vertex';");
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
