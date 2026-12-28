// editor · scatter
import {
  NW_SCATTER_CURRENT, nwCapacityIssue, nwCreateStructureMeter, nwCreateScatterDraft, nwCreateScatterSource, nwDrawScatterMask, nwMountScatterPresetEditor,
  nwScatterPolygonShape, nwScatterStampDefinition,
} from "mappo:native";
import {
  countryCoverage,
} from "../ground/coverage.js";
import {nwEvaluateScatter} from "../forest/scatter.js";
import {
  nwScatterPick, nwScatterPresentation,
} from "../forest/picking.js";
import {
  r20CrownRadius,
} from "../forest/crowns.js";

export function nwMountScatterEditor({doc,canvas,view,camera,busy,api,currentReview,cancel,repaint,status,onError,decorBlock,crownAmount=()=>countryCoverage}){
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;},button=(id,text,fn,parent=panel)=>{const b=make('button',id,text);b.type='button';b.addEventListener('click',()=>{try{fn();}catch(e){onError(e);}});parent.append(b);return b;};
 const style=make('style');style.textContent='#nw-scatter-panel{position:fixed;right:12px;top:64px;bottom:42px;width:330px;overflow:auto;z-index:35;background:#f6f3e8;color:#283b36;border:1px solid #7b9187;border-radius:8px;padding:14px;box-sizing:border-box;box-shadow:0 6px 24px #0003}#nw-scatter-panel[hidden]{display:none}#nw-scatter-panel label{display:block;margin:8px 0}#nw-scatter-panel input:not([type=checkbox]),#nw-scatter-panel select{box-sizing:border-box;width:100%}#nw-scatter-panel fieldset{min-width:0}#nw-scatter-panel h2{margin:0;font-size:18px}#nw-scatter-panel .nw-scatter-variant{border-top:1px solid #bbc5b6;padding-top:8px;margin-top:8px}';doc.head.append(style);
 const toggle=make('button','nw-scatter-toggle','Visual detail');toggle.type='button';toggle.setAttribute('aria-controls','nw-scatter-panel');toggle.setAttribute('aria-expanded','false');doc.getElementById('nw-save').after(toggle);
 const panel=make('section','nw-scatter-panel');panel.hidden=true;panel.setAttribute('aria-label','Vegetation and props');doc.body.append(panel);panel.append(make('h2',null,'Vegetation and props'));button('nw-scatter-close','Close',()=>{pauseDrawing();panel.hidden=true;toggle.setAttribute('aria-expanded','false');repaint();if(hasDraft())resume.focus({preventScroll:true});});panel.append(make('p',null,'Paint a forest, review it and apply. Trees and shrubs become individual decorations. Click one on the map to move, resize or remove it. Rocks and stamps stay in their distribution.'));
 const message=make('p','nw-scatter-message'),form=make('fieldset','nw-scatter-fields');
 message.setAttribute('role','status');panel.append(message,form);
 const sourceSelect=make('select','nw-scatter-source');form.append(sourceSelect);
 const draft=nwCreateScatterDraft({view,currentReview});
 let selected=null,displayed=null;
 let mode=null,stroke=null,shape='brush',picked=null,cursor=null;
 const current=()=>draft.state?.sources.find(s=>s.key===selected);
 const counts=make('p','nw-scatter-counts');
 // Restore only user-hidden props. A reserved cell is a tree or shrub
 // handed to Decor, including a plant the user has since removed.
 const reservedBySource=new WeakMap();
 function reservedCells(s){
  const d=draft.base.document,old=d.scatter?.sources.find(r=>r.key===s.key);
  if(!old?.suppressed.length||s.seed!==old.seed)return null;
  if(!reservedBySource.has(old)){
   const cells=new Map();
   nwEvaluateScatter({...d.scatter,sources:[old]},d.project,nwCreateStructureMeter(),d.palette??null,cells);
   reservedBySource.set(old,cells.get(s.key)??null);
  }
  return reservedBySource.get(old);
 }
 function changeGrid(s,field,value){
  s[field]=value;
  const old=draft.base.document.scatter?.sources.find(r=>r.key===s.key);
  if(!old)return;
  // Reviewed consent for any hidden prop is checked independently by the host.
  s.suppressed=s.seed===old.seed&&s.cellMetres===old.cellMetres?[...old.suppressed]:[];
 }
 function updateCounts(){
  const s=current();
  if(s){
   const cells=reservedCells(s);
   const hidden=s.suppressed.filter(id=>!cells?.has(id)).length;
   counts.textContent=s.operations.length+' paint/erase shapes · '+s.exclusions.custom.length+' custom exclusions · '+hidden+' hidden instances';
  }
 }
 const mark=()=>{draft.changed();picked=null;updateCounts();message.textContent='Draft changes — Review and Apply to save';repaint();};
 const field=(parent,id,label,type,value,update,min,max,step,markChange=true)=>{const l=make('label',null,label),e=make('input',id);e.type=type;if(type==='checkbox')e.checked=value;else e.value=value;if(min!==undefined)e.min=min;if(max!==undefined)e.max=max;if(step!==undefined)e.step=step;l.append(e);parent.append(l);e.addEventListener('change',()=>{update(type==='checkbox'?e.checked:type==='number'?Number(e.value):e.value);if(markChange)mark();});return e;};
 const props=make('section','nw-scatter-properties');
 function keepStroke(){
  if(!stroke)return false;
  message.textContent='Finish the shape or stop drawing before changing source.';
  canvas.focus({preventScroll:true});return true;
 }
 button('nw-scatter-new','New source',()=>{if(keepStroke()||busy()||denied())return;let n=1;while(draft.state.sources.some(s=>s.key==='grove-'+n)||draft.base.document.scatter?.sources.some(s=>s.key==='grove-'+n))n++;const s=nwCreateScatterSource('grove-'+n,'Grove '+n);draft.state.sources.push(s);selected=s.key;mark();render();},form);
 button('nw-scatter-remove','Remove source',()=>{if(keepStroke()||busy()||!current())return;draft.remove(selected);selected=draft.state.sources[0]?.key??null;mark();render();},form);form.append(props);
 const tools=make('section','nw-scatter-tools');form.append(tools);
 const shapeLabel=make('label',null,'Paint shape'),shapeSelect=make('select','nw-scatter-shape');for(const [value,title] of [['brush','Brush'],['polygon','Polygon']]){const o=make('option',null,title);o.value=value;shapeSelect.append(o);}shapeLabel.append(shapeSelect);tools.append(shapeLabel);shapeSelect.addEventListener('change',()=>{shape=shapeSelect.value;stroke=null;repaint();});
 const radiusInput=field(tools,'nw-scatter-radius','Brush radius (m)','number',10,()=>{},.1,100,'any',false);
 function validRadius(){
  const r=radiusInput.valueAsNumber;
  if(Number.isFinite(r)&&r>=.1&&r<=100)return r;
  message.textContent='Enter a brush radius from 0.1 to 100 m. Previous marks are retained.';
  return null;
 }
 function arm(next){if(busy()||!current()||next!=='inspect'&&denied())return;mode=next;stroke=null;cursor=null;picked=null;message.textContent=next==='inspect'?'Click a visible instance to inspect it':shape==='polygon'?'Click polygon corners; E, Enter or Finish shape completes it':'Drag on the map; release to add a draft shape';canvas.focus({preventScroll:true});repaint();}
 for(const [key,title] of [['paint','Paint'],['erase','Erase'],['exclude','Exclude'],['inspect','Inspect instances']])button('nw-scatter-'+key,title,()=>arm(key),tools);
 function addShape(){const s=current();if(!s||!stroke||stroke.aborted)return;if(stroke.source!==s.key)throw Error('The drawing belongs to a different source.');let mask;if(shape==='polygon'){if(stroke.points.length<3){message.textContent='A polygon needs at least three corners';return;}mask=nwScatterPolygonShape(stroke.points);}else mask={kind:'stroke',points:stroke.points,radius:stroke.radius};
  draft.addShape(s,mode,mask);stroke=null;cursor=null;mark();message.textContent='Shape added to draft — Review to preview the distribution';repaint();}
 button('nw-scatter-finish','Finish shape',addShape,tools);button('nw-scatter-stop','Stop drawing',()=>{mode=null;stroke=null;repaint();},tools);
 const instance=make('section','nw-scatter-instance');form.append(instance);const instanceName=make('p','nw-scatter-instance-name');instance.append(instanceName);
 button('nw-scatter-suppress','Hide selected instance',()=>{if(!picked||!current())return;if(!current().suppressed.includes(picked.id))current().suppressed.push(picked.id);mark();message.textContent='Instance hidden in draft — Review and Apply';},instance);
 button('nw-scatter-restore','Restore all hidden instances',()=>{const s=current();if(!s)return;
  const cells=reservedCells(s);
  s.suppressed=s.suppressed.filter(id=>cells?.has(id));mark();},instance);
 const stampLabel=make('label',null,'Physical conversion stamp'),stampSelect=make('select','nw-scatter-conversion-stamp');stampLabel.append(stampSelect);instance.append(stampLabel);
 const hasDraft=()=>draft.dirty||!!stroke;
 // The map owns the outline until approval. Never add a half-drawn
 // forest to the separate vegetation editor or one of its presets.
 function reviewForest(base,polygons){
  if(view()!==base||hasDraft()||presets.open)throw Error('Finish the current vegetation edit first.');
  const planting=nwCreateScatterDraft({view,currentReview});
  planting.load(base);
  const sources=planting.state.sources;
  let n=1;
  while(sources.some(s=>s.key==='forest-'+n))n++;
  const source=nwCreateScatterSource('forest-'+n,'Forest '+n);
  source.operations.push({key:'forest',mode:'paint',shape:{kind:'polygon',polygons}});
  sources.push(source);
  return api.edit.previewScatter({text:JSON.stringify(planting.state),expectedRevision:base.revision});
 }
 const paused=make('section','nw-scatter-paused');
 paused.hidden=true;paused.setAttribute('aria-label','Unfinished forest');
 paused.style.cssText='position:fixed;right:12px;top:68px;z-index:35;background:#faf9f3;color:#283b36;border:1px solid #7b9187;border-radius:8px;padding:10px;max-width:calc(100vw - 48px)';
 doc.body.append(paused);
 const resume=button('nw-scatter-resume','Resume forest',()=>{
  panel.hidden=false;paused.hidden=true;toggle.setAttribute('aria-expanded','true');
  repaint();(ownsReview()?applyButton:stroke?canvas:reloadButton).focus({preventScroll:true});
 },paused);
 const discard=button('nw-scatter-discard','Discard draft',()=>{
  if(busy()&&!ownsReview())return;
  if(ownsReview())cancel();
  load();paused.hidden=true;repaint();doc.getElementById('nw-add').focus({preventScroll:true});
 },paused);
 function denied(){
  const reason=decorBlock();
  if(!reason)return false;
  message.textContent=reason;status(reason,true);return true;
 }
 const ownsReview=()=>!!draft.receipt();
 function accepted(review,result){
  if(draft.matchesAcceptance(review,result))load();
 }
 button('nw-scatter-convert','Convert using stamp',()=>{
  if(!picked||!stampSelect.value||busy())return;
  if(hasDraft())throw Error('Apply or reload draft changes before physical conversion');
  mode=null;
  const owner=draft.base;
  draft.attach(api.edit.previewScatterConversion({sourceKey:selected,instanceId:picked.id,definitionId:stampSelect.value,expectedRevision:owner.revision}),owner);
  repaint();
 },instance);
 function preview(revalidate){
  if(!draft.dirty||busy()||presets.open||denied())return;
  if(stroke){message.textContent='Finish the current shape before reviewing.';return;}
  mode=null;cursor=null;
  try{
   const {receipt,refusal}=draft.preview(revalidate,q=>api.edit.previewScatter(q));
   if(refusal){message.textContent=refusal;return;}
   const s=receipt.scatter;
   message.textContent=s.planted+' planted · '+s.instances+' live instances · '+s.historyBytes+' history bytes · '+s.jointSummary.combinedRecords+'/'+s.capacity+' joint records · '+s.jointSummary.totalDecodedPixels+'/4194304 pixels. Preview only — Apply or Cancel.';
  }catch(error){
   if(error?.message?.includes('Blue spruce scale')){
    message.textContent='Drawing retained. Reduce Blue spruce scale to 2.7× or less (5.4 m maximum radius).';
    return;
   }
   const limit=nwCapacityIssue(error?.message,error?.diagnostic?.code);
   message.textContent='Review refused. Drawing retained. '+(limit?limit.title+'. '+limit.fix:'Check the reported problem and review again.');
   onError(error);
  }
  repaint();
 }
 const reviewButton=button('nw-scatter-review','Review distribution',()=>preview(false));
 const revalidateButton=button('nw-scatter-revalidate','Revalidate and review',()=>preview(true));
 const applyButton=button('nw-scatter-apply','Apply reviewed detail',()=>{
  const receipt=draft.receipt();if(!receipt)return;
  api.edit.apply(receipt.reviewId,receipt.effects.map(e=>e.id));
 });
 const cancelButton=button('nw-scatter-cancel','Cancel review',()=>{if(ownsReview())cancel();});
 applyButton.disabled=cancelButton.disabled=true;
 const reloadButton=button('nw-scatter-reload','Reload saved sources',()=>{if(busy()||presets.open)return;load();repaint();});
 doc.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.defaultPrevented&&!doc.querySelector('dialog:modal')&&!panel.hidden&&ownsReview()&&!presets.open){
   e.preventDefault();e.stopPropagation();cancel();
  }
 });
 function load(){
  if(!view())return;
  draft.load();
  selected=draft.state.sources.some(s=>s.key===selected)?selected:draft.state.sources[0]?.key??null;
  displayed=draft.base;mode=null;stroke=null;cursor=null;picked=null;
  render();message.textContent='Saved sources loaded. New sources remain drafts until Apply.';
 }
 function render(){if(!draft.state)return;sourceSelect.replaceChildren();for(const s of draft.state.sources){const o=make('option',null,s.name);o.value=s.key;sourceSelect.append(o);}sourceSelect.value=selected??'';props.replaceChildren();const s=current();if(s){field(props,'nw-scatter-name','Name','text',s.name,v=>{s.name=v;sourceSelect.selectedOptions[0].textContent=v;});field(props,'nw-scatter-seed','Seed','number',s.seed,v=>changeGrid(s,'seed',v),0,4294967295,1);field(props,'nw-scatter-cell','Cell size (m)','number',s.cellMetres,v=>changeGrid(s,'cellMetres',v),2,100,1);field(props,'nw-scatter-density','Density','number',s.density,v=>s.density=v,0,1,.05);field(props,'nw-scatter-spacing','Minimum canopy gap (m)','number',s.minSpacingMetres,v=>s.minSpacingMetres=v,0,32,.5);
   for(const [key,title] of [['buildingClearanceMetres','Building clearance (m)'],['roadClearanceMetres','Road clearance (m)'],['pathClearanceMetres','Path clearance (m)'],['waterClearanceMetres','Water clearance (m)']])field(props,'nw-scatter-'+key,title,'number',s.exclusions[key],v=>s.exclusions[key]=v,0,32,.5);field(props,'nw-scatter-protected','Exclude protected areas','checkbox',s.exclusions.protectedAreas,v=>s.exclusions.protectedAreas=v);
   updateCounts();props.append(counts);
   props.append(make('small','nw-scatter-placement',s.algorithm===NW_SCATTER_CURRENT?
    'Current spacing and exclusions. Older builds may refuse this city.':
    'Original spacing and exclusions preserved. Create a new source for corrected warped stamp spacing.'));
   const defs=view().document.project.world.entities.filter(nwScatterStampDefinition);
   for(const [index,v] of s.variants.entries()){const card=make('section',null);card.className='nw-scatter-variant';card.append(make('strong',null,'Variant '+(index+1)));const appearance=make('select','nw-scatter-variant-'+index);for(const [key,title] of [['oak','Tree'],['pine','Blue spruce'],['shrub','Shrub'],['rock','Rock'],...defs.map(d=>['stamp:'+d.id,d.payload.name])]){const o=make('option',null,title);o.value=key;appearance.append(o);}if(v.appearance.kind==='stamp'&&!defs.some(d=>d.id===v.appearance.definitionId)){
    const missing=make('option',null,'Missing stamp · choose a replacement');missing.value='stamp:'+v.appearance.definitionId;missing.disabled=true;appearance.append(missing);
   }
   appearance.value=v.appearance.kind==='stamp'?'stamp:'+v.appearance.definitionId:v.appearance.key;card.append(appearance);appearance.addEventListener('change',()=>{v.appearance=appearance.value.startsWith('stamp:')?{kind:'stamp',definitionId:appearance.value.slice(6)}:{kind:'builtin',key:appearance.value};mark();render();});field(card,'nw-scatter-weight-'+index,'Weight','number',v.weight,n=>v.weight=n,1,100,1);const pine=v.appearance.kind==='builtin'&&v.appearance.key==='pine',maxScale=pine?2.7:4;
   field(card,'nw-scatter-min-scale-'+index,'Minimum scale','number',v.scale.min,n=>v.scale.min=n,.25,maxScale,.05);
   field(card,'nw-scatter-max-scale-'+index,'Maximum scale','number',v.scale.max,n=>v.scale.max=n,.25,maxScale,.05);
   field(card,'nw-scatter-min-rotation-'+index,'Minimum rotation (degrees)','number',pine?0:v.rotationDegrees.min,n=>v.rotationDegrees.min=n,0,360,1);field(card,'nw-scatter-max-rotation-'+index,'Maximum rotation (degrees)','number',pine?0:v.rotationDegrees.max,n=>v.rotationDegrees.max=n,0,360,1);for(const k of ['min','max'])card.querySelector('#nw-scatter-'+k+'-rotation-'+index).disabled=pine;if(pine)card.append(make('p',null,'Pines always point north. Maximum scale is 2.7× (5.4 m radius).'));button('nw-scatter-remove-variant-'+index,'Remove variant',()=>{s.variants.splice(index,1);mark();render();},card);props.append(card);}
   button('nw-scatter-add-variant','Add variant',()=>{if(s.variants.length>=8)throw Error('A source supports up to eight variants');let n=1;while(s.variants.some(v=>v.key==='variant-'+n))n++;s.variants.push({key:'variant-'+n,weight:1,appearance:{kind:'builtin',key:'shrub'},scale:{min:1,max:1},rotationDegrees:{min:0,max:360}});mark();render();},props);
  }
  stampSelect.replaceChildren();const option=make('option',null,'Choose a decorative stamp');option.value='';stampSelect.append(option);for(const e of view().document.project.world.entities)if(e.kind==='assetDefinition'&&e.payload.assetKind==='decorative-building'){const o=make('option',null,e.payload.name);o.value=e.id;stampSelect.append(o);}tools.hidden=instance.hidden=!s;instanceName.textContent=picked?'Selected visual variant: '+picked.variantKey:'Inspect an instance to hide or convert it';
 }
 sourceSelect.addEventListener('change',()=>{if(keepStroke()){sourceSelect.value=selected;return;}selected=sourceSelect.value;mode=null;stroke=null;picked=null;render();repaint();});toggle.addEventListener('click',()=>{if(busy()&&!ownsReview()){status('Finish or cancel the current edit before opening visual detail');return;}panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden&&!draft.state)load();if(panel.hidden)pauseDrawing();repaint();});
 function pauseDrawing(){
  cursor=null;
  if(!stroke)mode=null;
 }
 function point(e){const rect=canvas.getBoundingClientRect(),c=camera();return{x:Math.round((c.x+(e.clientX-rect.left-rect.width/2)/c.zoom)*1000)/1000||0,y:Math.round((c.y-(e.clientY-rect.top-rect.height/2)/c.zoom)*1000)/1000||0};}
 const intercept=e=>{e.preventDefault();e.stopImmediatePropagation();};
 canvas.addEventListener('pointerdown',e=>{if(panel.hidden||!mode||busy()||e.button!==0)return;intercept(e);if(mode!=='inspect'&&denied())return;const p=point(e);cursor=p;if(mode==='inspect'){if(draft.dirty){message.textContent='Apply or reload draft changes before inspecting accepted instances';return;}const data=nwScatterPresentation(draft.base.document.scatter,draft.base.document.project,draft.base.document.palette??null);picked=nwScatterPick(data.instances,draft.base.document.project,selected,p,crownAmount());render();repaint();return;}if(shape==='polygon'){stroke??={source:selected,points:[]};stroke.points.push(p);}else{const radius=validRadius();if(radius===null)return;stroke={source:selected,points:[p],pointerId:e.pointerId,radius};canvas.setPointerCapture(e.pointerId);}canvas.focus({preventScroll:true});repaint();},true);
 canvas.addEventListener('pointermove',e=>{if(!panel.hidden&&mode&&mode!=='inspect'&&shape==='polygon'&&!busy()){cursor=point(e);repaint();return;}if(!stroke||shape!=='brush'||stroke.pointerId!==e.pointerId||stroke.aborted)return;intercept(e);const p=point(e),last=stroke.points.at(-1);if(Math.hypot(p.x-last.x,p.y-last.y)<Math.max(.25,stroke.radius/6))return;if(stroke.points.length>=128){stroke.aborted=true;message.textContent='Stroke exceeds 128 points; it was discarded. Draw a shorter stroke.';repaint();return;}stroke.points.push(p);repaint();},true);
 canvas.addEventListener('pointerup',e=>{if(!stroke||shape!=='brush'||stroke.pointerId!==e.pointerId)return;intercept(e);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(stroke.aborted){stroke=null;repaint();return;}addShape();},true);
 function interruptBrush(e){
  if(stroke?.pointerId!==e.pointerId)return;
  stroke=null;mode=null;cursor=null;repaint();
 }
 canvas.addEventListener('pointercancel',interruptBrush,true);
 canvas.addEventListener('lostpointercapture',interruptBrush,true);
 canvas.addEventListener('keydown',e=>{if(panel.hidden||!mode||busy())return;if(e.key==='Escape'){intercept(e);mode=null;stroke=null;repaint();}else if((e.key==='Enter'||e.key.toLowerCase()==='e')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&stroke&&shape==='polygon'){intercept(e);if(!e.repeat)try{addShape();}catch(error){onError(error);}}},true);
 canvas.addEventListener('contextmenu',e=>{if(panel.hidden||!mode)return;intercept(e);mode=null;stroke=null;message.textContent='Drawing stopped';repaint();},true);
 const presets=nwMountScatterPresetEditor({doc,parent:panel,view,busy,api,clean:()=>!stroke&&draft.clean,selected:()=>selected,stop:()=>{mode=null;stroke=null;},add:(state,key,original)=>{if(draft.dirty||busy()||view()!==original)throw Error('City or draft changed');draft.load(original,state);selected=key;mode=null;stroke=null;mark();render();message.textContent='No area painted yet — Paint, then Review and Apply.';},repaint,status,onError});
 function sync(){
  presets.sync();
  const v=view();
  if(!v)return;
  const transition=draft.reconcile(!!stroke);
  if(transition==='empty'){if(panel.hidden)return;load();}
  else if(transition==='replace'){selected=null;load();}
  else if(transition==='reload')load();
  else if(transition==='ended')message.textContent=draft.dirty?'Review ended. Drawing retained. Review again or discard the draft.':'Review ended.';
  paused.hidden=!panel.hidden||!hasDraft();
  discard.disabled=busy()&&!ownsReview();
  applyButton.disabled=cancelButton.disabled=!ownsReview();
  if(panel.hidden)return;
  if(busy()&&mode&&!stroke)mode=null;
  if(v!==displayed){
   displayed=v;
   if(v!==draft.base){
    picked=null;render();
    message.textContent='City changed. Draft retained. Choose Revalidate and review to check it against the current city.';
   }
  }
  const locked=busy()||presets.open;
  form.disabled=locked;
  reviewButton.disabled=locked||!draft.dirty;
  revalidateButton.hidden=v===draft.base||!draft.dirty;
  revalidateButton.disabled=locked;
  reloadButton.disabled=locked;
  reloadButton.textContent=hasDraft()?'Discard draft and reload saved sources':'Reload saved sources';
 }
 return Object.freeze({reviewForest,get open(){return !panel.hidden||presets.open;},get dirty(){return hasDraft();},get pending(){return hasDraft();},openSource(key){if(busy()||hasDraft())return status('Apply or Reload saved sources before opening another source');load();if(!draft.state.sources.some(s=>s.key===key))return status('Source no longer exists');selected=key;mode=null;stroke=null;panel.hidden=false;toggle.setAttribute('aria-expanded','true');render();message.textContent='No area painted yet — Paint, then Review and Apply.';repaint();},beforeReview(){presets.beforeReview();},presetOwnership(){return presets.ownership();},accepted,sync,
  draw(ctx,{camera:c,width,height}){if(panel.hidden)return;ctx.save();for(const pending of draft.masks)nwDrawScatterMask(ctx,pending.shape,pending.mode,{camera:c,width,height});if(stroke){const points=shape==='polygon'&&cursor?[...stroke.points,cursor]:stroke.points;nwDrawScatterMask(ctx,shape==='polygon'?{kind:'polygon',polygons:[{outer:points,holes:[]}]}:{kind:'stroke',points,radius:stroke.radius},mode,{camera:c,width,height});}if(picked){ctx.beginPath();ctx.arc(width/2+(picked.x-c.x)*c.zoom,height/2-(picked.y-c.y)*c.zoom,r20CrownRadius(picked,draft.base.document.project,crownAmount())*c.zoom+3,0,2*Math.PI);ctx.strokeStyle='#087b83';ctx.lineWidth=2;ctx.stroke();}ctx.restore();}});
}
