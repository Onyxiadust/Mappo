const fs=require('fs'),assert=require('assert/strict')
let html=fs.readFileSync('MappoStudio-RDA-13C.html','utf8')
function patch(a,b){assert.equal(html.split(a).length,2,a);html=html.replace(a,()=>b)}
patch('function nwDrawNative(ctx,plan,',fs.readFileSync(__dirname+'/country.js','utf8')+'\nfunction nwDrawNative(ctx,plan,')
patch('contrastOutlines=false,mountainContext=null,mountainDraft=null){','contrastOutlines=false,mountainContext=null,mountainDraft=null,coverAmount=0){')
patch(' const terracePatterns=new Map();',` if(coverAmount&&terrainMode==='relief')countryPaint(ctx,plan,camera,width,height,coverAmount);
 const terracePatterns=new Map();`)
patch('mountainView(scene,physical,appearance,mountainDraft),mountainDraft);','mountainView(scene,physical,appearance,mountainDraft),mountainDraft,!physical&&view.groundDetail?countryCoverage:0);')
patch('roofs,scenery,null,false,mode);','roofs,scenery,null,false,mode,false,null,null,countryCoverage);')
patch('camera,density,detail=100}){','camera,density,detail=100,coverage=countryDefault}){\n countryCoverage=coverage;')
patch('mode:display.value,density:decorationDensity,detail:vergeDensity};','mode:display.value,density:decorationDensity,detail:vergeDensity,coverage:countryCoverage};')
patch('nwStudioRunner((scene,image,{mode,camera,density,detail})=>{','nwStudioRunner((scene,image,{mode,camera,density,detail,coverage})=>{')
patch('if(density!==decorationDensity||detail!==vergeDensity)', 'if(density!==decorationDensity||detail!==vergeDensity||coverage!==countryCoverage)')
patch('detailFrame={scene,image,mode,camera,detail};','detailFrame={scene,image,mode,camera,detail,coverage};')
patch('overviewFrame={scene,image,mode,detail};','overviewFrame={scene,image,mode,detail,coverage};')
patch('overviewFrame={scene,image,mode:display.value,detail:vergeDensity};','overviewFrame={scene,image,mode:display.value,detail:vergeDensity,coverage:countryCoverage};')
patch('detailFrame={scene,image,camera,mode:display.value,detail:vergeDensity};','detailFrame={scene,image,camera,mode:display.value,detail:vergeDensity,coverage:countryCoverage};')
patch('return f?.scene===scene&&f.detail===vergeDensity','return f?.scene===scene&&f.coverage===countryCoverage&&f.detail===vergeDensity')
patch(" const wildOn=check(vegetation,'earth-wild'",` const coverLabel=make(nature.panel,'label',null,'Ground coverage ');
 const surfaceOutput=make(coverLabel,'output'),surfaceSlider=make(coverLabel,'input','earth-coverage');
 surfaceSlider.type='range';surfaceSlider.min=0;surfaceSlider.max=100;surfaceSlider.step=1;surfaceSlider.title=countryHelp;
 surfaceSlider.setAttribute('aria-label','Ground coverage');
 syncCountry=()=>readCountry(surfaceSlider,surfaceOutput);syncCountry();
 let coverFrame;
 surfaceSlider.oninput=()=>{
  countryCoverage=surfaceSlider.valueAsNumber;syncCountry();
  releaseFrames();clearTimeout(coverFrame);coverFrame=setTimeout(()=>{if(frame.isConnected&&!frame.hidden)paint()},80);
 };
 const wildOn=check(vegetation,'earth-wild'`)
patch(" setting('ground-detail','Ground textures');",` setting('ground-detail','Ground textures');
 const surfaceSlider=control('coverage','Ground coverage','range'),surfaceOutput=make('output',surfaceSlider.parentElement);
 surfaceOutput.setAttribute('for',surfaceSlider.id);
 surfaceSlider.min=0;surfaceSlider.max=100;surfaceSlider.step=1;surfaceSlider.title=countryHelp;
 surfaceSlider.oninput=()=>{
  countryCoverage=surfaceSlider.valueAsNumber;readCountry(surfaceSlider,surfaceOutput);syncCountry();
  if(!queuedVerge){queuedVerge=true;requestAnimationFrame(()=>{queuedVerge=false;repaint()})}
 };`)
patch('  showVerge(verge,amount);verge.disabled=',`  readCountry(surfaceSlider,surfaceOutput);
  surfaceSlider.disabled=physical||terrain.value!=='relief'||!get('ground-detail').checked;
  surfaceSlider.title=surfaceSlider.disabled?'Choose Artistic or Hybrid, Relief and Ground textures to see coverage.':countryHelp;
  showVerge(verge,amount);verge.disabled=`)
patch('  reset();storeGround(100);','  countryCoverage=countryDefault;syncCountry();reset();storeGround(100);')
patch('  studio.reset();earth.stop();',`  studio.reset();earth.stop();
  const coverageControl=doc.getElementById('nw-display-coverage');
  if(coverageControl){coverageControl.value=countryCoverage;coverageControl.oninput()}`)
patch('NW_CANVAS_SCHEMA.properties.groundDetail=', 'NW_CANVAS_SCHEMA.properties.groundCoverage=yardNumber(0,100);\nNW_CANVAS_SCHEMA.properties.groundDetail=')
patch('return s.groundDetail===undefined&&s.decorationDensity===undefined', 'return s.groundCoverage===undefined&&s.groundDetail===undefined&&s.decorationDensity===undefined')
patch('if(s.groundDetail!==undefined&&!Number.isInteger',`if(s.groundCoverage!==undefined&&!Number.isInteger(s.groundCoverage))nwCanvasFail('Choose a whole ground coverage percentage.');
 if(s.groundDetail!==undefined&&!Number.isInteger`)
patch('if(a.groundDetail!==b.groundDetail||a.decorationDensity', "if(a.groundCoverage!==b.groundCoverage)out.push('defaults');if(a.groundDetail!==b.groundDetail||a.decorationDensity")
patch("if(JSON.stringify(a.defaults)!==JSON.stringify(b.defaults))out.push('defaults')","if(!out.includes('defaults')&&JSON.stringify(a.defaults)!==JSON.stringify(b.defaults))out.push('defaults')")
patch("surfaceSlider.min=0;surfaceSlider.max=100;surfaceSlider.step=1;surfaceSlider.title=countryHelp;\n surfaceSlider.oninput=",`surfaceSlider.min=0;surfaceSlider.max=100;surfaceSlider.step=1;surfaceSlider.title=countryHelp;
 surfaceSlider.style.width='36%';
 surfaceSlider.onchange=()=>storeGround(vergeDensity,countryCoverage);
 surfaceSlider.oninput=`)
patch('syncCountry();reset();storeGround(100);','syncCountry();reset();storeGround(100,countryDefault);')
patch("make('small',footer,'Ground detail saves with the map.');","make('small',footer,'Both ground sliders save with the map.');")
patch('queuePaint,changeLayer,value=>{\n   const before=host.view(),old=before.document.canvas?.groundDetail??100;\n   if(value===old)return;',`queuePaint,changeLayer,(value,coverage=countryCoverage)=>{
   const before=host.view(),old=before.document.canvas?.groundDetail??100,prior=before.document.canvas?.groundCoverage??countryDefault;
   if(value===old&&coverage===prior)return;`)
patch('const state={...(before.document.canvas??nwEmptyCanvas()),groundDetail:value};',`const state={...(before.document.canvas??nwEmptyCanvas())};
    if(value!==old)state.groundDetail=value;
    if(coverage!==prior)state.groundCoverage=coverage;`)
patch("if(review?.appearance?.changedScopes?.[0]==='decorations'&&!review.effects.length&&host.isReviewCurrent(review))commitReview([]);",`if(review?.appearance?.changedScopes?.length&&review.appearance.changedScopes.every(k=>k==='defaults'||k==='decorations')&&!review.effects.length&&host.isReviewCurrent(review))commitReview([]);`)
patch('    vergeDensity=host.view().document.canvas?.groundDetail??100;',`    countryCoverage=host.view().document.canvas?.groundCoverage??countryDefault;syncCountry();
    vergeDensity=host.view().document.canvas?.groundDetail??100;`)
patch('  vergeDensity=view.document.canvas?.groundDetail??100;',`  countryCoverage=view.document.canvas?.groundCoverage??countryDefault;syncCountry();
  vergeDensity=view.document.canvas?.groundDetail??100;`)
patch('  const coverageControl=doc.getElementById(\'nw-display-coverage\');',`  countryCoverage=view()?.document?.canvas?.groundCoverage??countryDefault;syncCountry();
  const coverageControl=doc.getElementById('nw-display-coverage');`)
patch('doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity,...(vergeDensity', 'doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity,groundCoverage:countryCoverage,...(vergeDensity')
new Function(html.split('<script>(function(){')[1].split('nwMountPreview();')[0])()
fs.writeFileSync('MappoStudio-RDA-14.html',html)
