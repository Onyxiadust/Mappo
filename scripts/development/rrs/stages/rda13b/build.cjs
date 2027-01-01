const fs=require('fs'),assert=require('assert/strict')
let html=fs.readFileSync('MappoStudio-RDA-13A.html','utf8')
function patch(a,b){assert.equal(html.split(a).length,2,a);html=html.replace(a,()=>b)}
patch('NW_CANVAS_SCHEMA.properties.decorationDensity=', 'NW_CANVAS_SCHEMA.properties.groundDetail=yardNumber(0,100);\nNW_CANVAS_SCHEMA.properties.decorationDensity=')
patch(' density:yardNumber(0,100),deterioration:', ' groundDetail:yardNumber(0,100),density:yardNumber(0,100),deterioration:')
patch('  const n=o.points.length;\n  if((blooms',`  const n=o.points.length;
  if(o.groundDetail!==undefined&&!Number.isInteger(o.groundDetail))nwCanvasFail('Choose a whole ground detail percentage.');
  if((blooms`)
patch('if(s.decorationDensity!==undefined&&!Number.isInteger',`if(s.groundDetail!==undefined&&!Number.isInteger(s.groundDetail))nwCanvasFail('Choose a whole ground detail percentage.');
 if(s.decorationDensity!==undefined&&!Number.isInteger`)
patch('return s.decorationDensity===undefined&&!s.landscapeEdited','return s.groundDetail===undefined&&s.decorationDensity===undefined&&!s.landscapeEdited')
patch('if(a.decorationDensity!==b.decorationDensity','if(a.groundDetail!==b.groundDetail||a.decorationDensity!==b.decorationDensity')
patch(" if(kind==='ruins'&&prior.deterioration", " if(prior.groundDetail!==undefined)r.groundDetail=prior.groundDetail;\n if(kind==='ruins'&&prior.deterioration")
patch(' if(!vergeDensity)return;\n const fraction=vergeDensity/100;', ' let fraction;')
patch('  const isRuin=kind===\'ruins\';',`  fraction=(o.r.groundDetail??vergeDensity)/100;
  if(!fraction)continue;
  const isRuin=kind==='ruins';`)
patch('  <label data-wild style=',`  <div data-verge hidden>
   <label style="margin-bottom:3px">Ground detail<output></output><input aria-label="Item ground detail" type="range" min="0" max="100" step="1"></label>
   <button type="button" data-map-detail style="background:none;color:#166859;font-size:12px;margin:0 12px 4px;padding:4px">Use map setting</button>
  </div>
  <label data-wild style=`)
patch("  const amount=panel.querySelector('[data-wild] input')",`  const section=panel.querySelector('[data-verge]'),detail=section.querySelector('input'),readout=section.querySelector('output'),inherit=section.querySelector('button');
  function detailLabel(r){
   const n=r.groundDetail??vergeDensity;
   detail.value=n;readout.textContent=(r.groundDetail===undefined?'Map · ':'')+(n?n+'%':'Off');
   inherit.hidden=r.groundDetail===undefined;
   detail.setAttribute('aria-valuetext',readout.textContent);
  }
  detail.oninput=()=>{
   if(!selected||drag)return;
   draft={...selected.r,groundDetail:detail.valueAsNumber};
   detailLabel(draft);queuePaint();
  };
  detail.onchange=()=>{if(draft)save('edit')};
  inherit.onclick=e=>{
   e.stopPropagation();if(!selected||drag)return;
   draft={...selected.r};delete draft.groundDetail;save('edit');
  };
  const amount=panel.querySelector('[data-wild] input')`)
patch('   const key=wildControl(r.kind);',`   section.hidden=!(item.fence||item.plant||r.kind==='hedge'||r.kind==='ruins'||Object.hasOwn(vergeSizes,r.kind));
   if(!section.hidden)detailLabel(r);
   const key=wildControl(r.kind);`)
patch('function nwMountDisplay(doc,canvas,layers,getLighting,repaint,changeLayer){','function nwMountDisplay(doc,canvas,layers,getLighting,repaint,changeLayer,storeGround){')
patch(' let queuedVerge=false;',` verge.onchange=()=>storeGround(vergeDensity);
 let queuedVerge=false;`)
patch("make('small',footer,'This view only');","make('small',footer,'Ground detail saves with the map.');")
patch("  reset();\n  if(!layers.solo&&layers.hidden.has('terrainBand'))", "  reset();storeGround(100);\n  if(!layers.solo&&layers.hidden.has('terrainBand'))")
patch("return overrides;},reset(){close();reset();}", "return overrides;},sync,reset(){close();reset();}")
patch('  if(layersUI)syncLayers(counts);',`  vergeDensity=view.document.canvas?.groundDetail??100;
  syncStudioVerge();displayUI?.sync();
  if(layersUI)syncLayers(counts);`)
patch('  displayUI=nwMountDisplay(doc,canvas,layers,displayLighting,queuePaint,changeLayer);',`  displayUI=nwMountDisplay(doc,canvas,layers,displayLighting,queuePaint,changeLayer,value=>{
   const before=host.view(),old=before.document.canvas?.groundDetail??100;
   if(value===old)return;
   try{
    if(!adminIdle()||roadDraft||appearanceEditor?.draftActive)return;
    const state={...(before.document.canvas??nwEmptyCanvas()),groundDetail:value};
    previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:before.revision,text:JSON.stringify(state)});
    if(review?.appearance?.changedScopes?.[0]==='decorations'&&!review.effects.length&&host.isReviewCurrent(review))commitReview([]);
   }catch(err){reportError(err)}
   finally{
    vergeDensity=host.view().document.canvas?.groundDetail??100;
    displayUI.sync();syncStudioVerge();queuePaint();
   }
  });`)
patch("doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity};","doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity,...(vergeDensity!==100?{groundDetail:vergeDensity}:{})};")
patch('  studio.reset();earth.stop();',`  studio.reset();earth.stop();
  vergeDensity=view()?.document?.canvas?.groundDetail??100;syncStudioVerge();
  const slider=doc.getElementById('nw-display-verge');
  if(slider){slider.value=vergeDensity;slider.oninput()}`)
new Function(html.split('<script>(function(){')[1].split('nwMountPreview();')[0])()
fs.writeFileSync('MappoStudio-RDA-13B.html',html)
