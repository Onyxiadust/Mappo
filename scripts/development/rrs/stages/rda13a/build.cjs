const fs=require('fs'),assert=require('assert/strict')
let html=fs.readFileSync('MappoStudio-RDA-13.html','utf8')
function patch(a,b){assert.equal(html.split(a).length,2,a);html=html.replace(a,()=>b)}
patch('function drawVerge(c,items,{camera,width,height}){',`let vergeDensity=100,syncStudioVerge=()=>{};
const vergeHelp='Adjust grass tufts, grit and soil around objects. Zero hides these details. Trees, ferns and decorations stay in place.';
function showVerge(input,output){
 input.value=vergeDensity;
 const label=vergeDensity?vergeDensity+'%':'Off';
 output.textContent=label;input.setAttribute('aria-valuetext',label);
}
function drawVerge(c,items,{camera,width,height}){
 if(!vergeDensity)return;
 const fraction=vergeDensity/100;`)
patch('  stain(0,0,w*1.24,h*1.38,colors[0],.32);','  stain(0,0,w*1.24,h*1.38,colors[0],.32*fraction);')
patch('colors[j%3],.13+rand()*.16);','colors[j%3],(.13+rand()*.16)*fraction);')
patch('   c.beginPath();c.ellipse(dx,dy,s*1.55,s,rand()*tau,0,tau);c.fill();',`   const angle=rand()*tau;
   if(i<Math.round(38*fraction)){c.beginPath();c.ellipse(dx,dy,s*1.55,s,angle,0,tau);c.fill();}`)
patch('  for(let i=0;i<(type===3?4:soil?4:7);i++){',`  const tufts=Math.floor((type===3||soil?4:7)*fraction+seed/4294967296);
  for(let i=0;i<tufts;i++){`)
patch(" setting('scatter-detail','Vegetation and props');",` setting('scatter-detail','Vegetation and props');
 const verge=control('verge','Ground detail','range'),amount=make('output',verge.parentElement);
 amount.setAttribute('for',verge.id);verge.min=0;verge.max=100;verge.step=1;verge.title=vergeHelp;
 let queuedVerge=false;
 verge.oninput=()=>{
  vergeDensity=verge.valueAsNumber;showVerge(verge,amount);
  syncStudioVerge();
  
  if(!queuedVerge){queuedVerge=true;requestAnimationFrame(()=>{queuedVerge=false;repaint()})}
 };`)
patch("  mode.value='artistic';terrain.value='relief';overrides={};","  mode.value='artistic';terrain.value='relief';overrides={};vergeDensity=100;syncStudioVerge();")
patch("  hint.textContent=descriptions[mode.value];",`  hint.textContent=descriptions[mode.value];
  showVerge(verge,amount);verge.disabled=physical||!!layers.solo||!get('scatter-detail').checked;`)
patch(" const wildOn=check(vegetation,'earth-wild'",` const vergeLabel=make(nature.panel,'label',null,'Ground detail ');
 const amount=make(vergeLabel,'output'),verge=make(vergeLabel,'input','earth-verge');
 verge.type='range';verge.min=0;verge.max=100;verge.step=1;verge.title=vergeHelp;
 verge.setAttribute('aria-label','Ground detail');syncStudioVerge=()=>showVerge(verge,amount);syncStudioVerge();
 let vergeTimer;
 verge.oninput=()=>{
  vergeDensity=verge.valueAsNumber;showVerge(verge,amount);
  const other=canvas.ownerDocument.getElementById('nw-display-verge');
  if(other){other.value=vergeDensity;other.oninput()}
  releaseFrames();clearTimeout(vergeTimer);vergeTimer=setTimeout(()=>paint(),80);
 };
 const wildOn=check(vegetation,'earth-wild'`)
patch('function nwStudioOverview(scene,{w,h,mode,camera,density}){',`function nwStudioOverview(scene,{w,h,mode,camera,density,detail=100}){
 vergeDensity=detail;`)
patch('mode:display.value,density:decorationDensity};','mode:display.value,density:decorationDensity,detail:vergeDensity};')
patch('nwStudioRunner((scene,image,{mode,camera,density})=>{','nwStudioRunner((scene,image,{mode,camera,density,detail})=>{')
patch('if(density!==decorationDensity){image.close?.();return}', 'if(density!==decorationDensity||detail!==vergeDensity){image.close?.();return}')
patch('detailFrame={scene,image,mode,camera};','detailFrame={scene,image,mode,camera,detail};')
patch('overviewFrame={scene,image,mode};','overviewFrame={scene,image,mode,detail};')
patch('overviewFrame={scene,image,mode:display.value};','overviewFrame={scene,image,mode:display.value,detail:vergeDensity};')
patch('detailFrame={scene,image,camera,mode:display.value};','detailFrame={scene,image,camera,mode:display.value,detail:vergeDensity};')
patch('return f?.scene===scene&&f.mode===display.value','return f?.scene===scene&&f.detail===vergeDensity&&f.mode===display.value')
new Function(html.split('<script>(function(){')[1].split('nwMountPreview();')[0])()
fs.writeFileSync('MappoStudio-RDA-13A.html',html)
