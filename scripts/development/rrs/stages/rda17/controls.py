from pathlib import Path
def install(src):
 def swap(a,b):
  nonlocal src
  assert src.count(a)==1,(a[:110],src.count(a))
  src=src.replace(a,b)
 swap(' function expandRoad(open){',Path(__file__).with_name('popup.js').read_text()+'\n function expandRoad(open){')
 swap("    const label=roadWidth.scope();","""    refreshFinish(roots[0].id,review);
    const label=roadWidth.scope();""")
 swap(" .ri #nw-editor-card .ri-width .rscale{", """ .ri #nw-editor-card .ri-width .r17{margin-top:11px;border-top:1px solid #e5e9e3;padding-top:11px}
 .ri #nw-editor-card .r17 .rline span,.ri #nw-editor-card .r17 output{font:600 12px system-ui;color:#346255}
 .ri #nw-editor-card .r17-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0 13px}
 .ri #nw-editor-card .ri-width .r17-grid button{display:block;min-width:0;min-height:0;font:600 11px/16px system-ui;padding:3px;background:white;color:#29463e;border:1px solid #d2ded5;border-radius:7px}
 .ri #nw-editor-card .ri-width .r17-grid button[aria-pressed=true]{background:#e4f2e9;color:#075847;box-shadow:inset 0 0 0 1px #126956;border-color:#126956}
 .ri #nw-editor-card .r17-grid canvas{display:block;width:100%;height:25px;position:static;pointer-events:none;border-radius:4px;margin:0 0 2px}
 .ri #nw-editor-card .ri-width .r17 input[type=range]{margin:5px 0 0}
 .ri #nw-editor-card .ri-width .rscale{""")
 swap("  roofSettings(){\n   const {canvas,project,palette}=host.view().document;", """  roadFinish(id){
   const view=host.view(),{canvas,project,palette}=view.document;
   const r=view.plan.roads.find(r=>r.id===id);
   if(!r||r.incline==='footRamp'||r.footpath)return null;
   const value=r17Overrides(canvas)?.get(id)??r17Default;
   const q=r17Survey(view.plan,project).survey(r);
   const custom=!!(canvas?.objects.find(o=>o.targetId===id)?.settings.surfaces?.road||canvas?.defaults?.surfaces?.road||
    palette?.objects?.find(o=>o.targetId===id)?.bindings?.some(b=>b.slot==='road.surface')||palette?.city?.some(b=>b.slot==='road.surface'));
   const display=custom?'Custom material':q.all?r17Names[q.urban]:q.spans.length&&q.rural!==q.urban?r17Names[q.rural]+' → '+r17Names[q.urban]:r17Names[q.rural];
   return {...value,display,custom};
  },
  roofSettings(){
   const {canvas,project,palette}=host.view().document;""")
 swap("if(q.operation==='mountain-setting'||q.operation==='roof-setting'", "if(q.operation==='road-finish'||q.operation==='mountain-setting'||q.operation==='roof-setting'")
 swap("   cardDraft={view,id:selectedId,request,character,mountain};", """   const finish=request.operation==='road-finish'?{ids:new Set(roadSections()),value:request.value}:null;
   cardDraft={view,id:selectedId,request,character,mountain,finish};""")
 swap("    if(request.operation==='mountain-setting'||request.operation==='roof-setting'", """    if(request.operation==='road-finish'){
     if(appearanceEditor?.draftActive)return 'Finish editing the saved appearance first.';
     const ids=new Set(roadSections()),prior=r17Overrides(view.document.canvas),value=request.value;
     if([...ids].every(id=>{
      const old=prior?.get(id)??r17Default;
      return old.surface===value.surface&&old.weathering===value.weathering;
     }))return;
     const canvas=r17WithFinish(view.document.canvas,ids,value);
     previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:view.revision,text:JSON.stringify(canvas)});
     if(!review)return el('nw-feedback')?.textContent||'Try another surface.';
     const scopes=review.appearance?.changedScopes;
     if(!scopes?.length||!scopes.every(k=>k.startsWith('object:')&&ids.has(k.slice(7)))||review.effects.length||
       review.intent.operation!=='canvas-appearance-edit'||!host.isReviewCurrent(review))return 'Check the changes below.';
     commitReview([]);
     return host.view()===view?'The road could not be updated.':undefined;
    }
    if(request.operation==='mountain-setting'||request.operation==='roof-setting'""")
 return src
