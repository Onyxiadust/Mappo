// editor · controls · nwMountPreview
import {
  adminIdle, appearanceEditor, camera, cancelReviewedFromUI, canvas, commitReview, creationBlock,
  displayLighting, displayUI, doc, el, host, integration, layers, paint, paletteBusy, previewEditorRequest,
  queuePaint, reportError, review, roadDraft, scatterEditor, status,
} from "mappo:context";
import {
  countryCoverage, countryDefault, syncCountry,
} from "../ground/coverage.js";
import {
  nwEmptyCanvas,
} from "mappo:native";
import {
  nwMountDisplay,
} from "./display.js";
import {
  nwMountScatterEditor,
} from "./scatter.js";
import {
  syncStudioVerge, vergeDensity,
} from "../ground/settings.js";

scatterEditor=nwMountScatterEditor({doc,canvas,decorBlock:()=>creationBlock('decor'),crownAmount:()=>el('nw-ground-detail').checked&&(displayUI?.terrainMode??'relief')==='relief'?countryCoverage:0,view:()=>host.view(),camera:()=>camera,busy:paletteBusy,api:integration.api,currentReview:()=>review,cancel:cancelReviewedFromUI,repaint:paint,status,onError:reportError});

displayUI=nwMountDisplay(doc,canvas,layers,displayLighting,queuePaint,(value,coverage=countryCoverage)=>{
   const before=host.view(),old=before.document.canvas?.groundDetail??100,prior=before.document.canvas?.groundCoverage??countryDefault;
   if(value===old&&coverage===prior)return;
   try{
    if(!adminIdle()||roadDraft||appearanceEditor?.draftActive)return;
    const state={...(before.document.canvas??nwEmptyCanvas())};
    if(value!==old)state.groundDetail=value;
    if(coverage!==prior)state.groundCoverage=coverage;
    previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:before.revision,text:JSON.stringify(state)});
    if(review?.appearance?.changedScopes?.length&&review.appearance.changedScopes.every(k=>k==='defaults'||k==='decorations')&&!review.effects.length&&host.isReviewCurrent(review))commitReview([]);
   }catch(err){reportError(err)}
   finally{
    countryCoverage=host.view().document.canvas?.groundCoverage??countryDefault;syncCountry();
    vergeDensity=host.view().document.canvas?.groundDetail??100;
    displayUI.sync();syncStudioVerge();queuePaint();
   }
  });
