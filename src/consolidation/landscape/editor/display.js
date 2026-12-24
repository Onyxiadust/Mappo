// editor · display
import {
  countryCoverage, countryDefault, countryHelp, readCountry, syncCountry,
} from "../ground/coverage.js";
import {
  showVerge, syncStudioVerge, vergeDensity, vergeHelp,
} from "../ground/settings.js";

export function nwMountDisplay(doc,canvas,layers,getLighting,repaint,changeLayer,storeGround){
 const bar=doc.querySelector('.ri-camera'),get=id=>doc.getElementById('nw-'+id);
 function make(tag,parent,text=''){
  const n=doc.createElement(tag);n.textContent=text;parent.append(n);return n;
 }
 function button(parent,id,text,click){
  const b=make('button',parent,text);b.type='button';b.id='nw-'+id;b.onclick=click;return b;
 }
 const style=make('style',doc.head);
 style.textContent=`
 .ri #nw-view-display{display:flex;align-items:center;gap:6px;height:30px}
 .ri #nw-view-display[aria-expanded=true]{background:#126b58;color:white}
 .ri #nw-view-display svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
 #nw-display-panel{position:absolute;z-index:25;left:12px;width:min(330px,calc(100% - 24px));border:1px solid #224f4233;border-radius:13px;background:#fffef7;color:#193f38;box-shadow:0 8px 28px #0c2e2933;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;font:600 14px/1.3 system-ui}
 #nw-display-panel[hidden]{display:none}
 #nw-display-panel button{color:inherit;font:inherit;padding:6px 9px;background:none;border:0;cursor:pointer;border-radius:7px}
 #nw-display-panel button:hover{background:#dfeee7;color:#075a48}
 #nw-display-panel :focus-visible{outline:2px solid #c68731;outline-offset:2px}
 #nw-display-panel>div:first-child,#nw-display-panel>div:last-child,#nw-display-panel label{display:flex;align-items:center;justify-content:space-between;gap:8px}
 #nw-display-panel>div:first-child{background:#153c38;color:white;font-size:16px;position:sticky;top:0;padding:7px 10px 7px 16px;z-index:1}
 #nw-display-panel>div:last-child{border-top:1px solid #cedcd3;padding:8px 10px 8px 16px;font-size:13px;color:#106656}
 #nw-display-panel small{font:12px system-ui;color:#536e64}
 #nw-display-panel .modes{display:grid;grid-template-columns:repeat(3,1fr);border-radius:10px;background:#e8eee7;padding:3px;margin:13px 14px 6px;font-size:13px}
 #nw-display-panel .modes button[aria-pressed=true]{background:#116a59;color:white}
 #nw-display-panel p{font:12px/1.45 system-ui;margin:5px 17px 9px;color:#536e64}
 #nw-display-panel label{margin:0 16px;min-height:33px;cursor:pointer;font:550 14px system-ui}
 #nw-display-panel label:has(input:disabled){opacity:.5;cursor:default}
 #nw-display-panel input{margin:0;accent-color:#116a59;cursor:pointer}
 #nw-display-panel input:disabled{cursor:default}
 #nw-display-panel input[type=checkbox]{appearance:none;background:#c6d2cb;width:32px;height:18px;border-radius:16px;padding:2px;border:0;box-sizing:border-box}
 #nw-display-panel input[type=checkbox]:checked{background:#116a59}
 #nw-display-panel input[type=checkbox]:before{content:'';display:block;background:white;border-radius:50%;height:14px;width:14px;box-shadow:0 1px 3px #18333333}
 #nw-display-panel input[type=checkbox]:checked:before{transform:translateX(14px)}
 #nw-display-panel input[type=range]{width:43%;min-width:0;margin-left:auto}
 #nw-display-panel input[type=color]{padding:0;border:0;background:none;width:34px;height:29px}
 #nw-display-panel output{width:38px;text-align:right;font:600 12px system-ui;color:#116a59;font-variant-numeric:tabular-nums}
 #nw-display-panel h3{font:700 11px system-ui;text-transform:uppercase;letter-spacing:1px;color:#597468;border-top:1px solid #dbe3dc;margin:9px 0 2px;padding:10px 16px 3px}
 #nw-display-panel label:last-of-type{margin-bottom:10px}
 @media(max-width:900px){.ri #nw-view-display span{display:none}}
 @media(max-width:600px){
  .ri .ri-camera #nw-view-display,.ri .ri-camera #nw-view-layers{width:26px;justify-content:center;padding:0}
  .ri .ri-camera #nw-view-layers[data-filtered=true]{gap:1px}
  .ri .ri-camera .nav-separator{margin:0}
  .ri .ri-camera #nw-fit{padding:5px}
 }
 `;
 const panel=make('section',canvas.parentElement);panel.id='nw-display-panel';panel.hidden=true;panel.setAttribute('aria-label','Map display');
 const trigger=button(bar,'view-display','',()=>panel.hidden?open():close());
 get('view-layers').after(trigger);
 trigger.title='Map display';trigger.setAttribute('aria-label','Map display');trigger.setAttribute('aria-controls',panel.id);trigger.setAttribute('aria-expanded','false');
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg'),path=doc.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 path.setAttribute('d','M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0');svg.append(path);trigger.append(svg);make('span',trigger,'Display');
 const header=make('div',panel,'Map display');
 const x=button(header,'display-close','×',()=>close(true));x.setAttribute('aria-label','Close display');
 const modes=make('div',panel);modes.className='modes';
 const descriptions={artistic:'Show map artwork and textures.',hybrid:'Show map artwork with physical outlines.',physical:'Show geometry without artwork or textures.'};
 const mode=get('display-mode'),tabs=[];
 for(const {value,textContent} of mode.options){
  const b=button(modes,'display-'+value,textContent,()=>{mode.value=value;refresh();});
  b.title=descriptions[value];tabs.push({b,value});
 }
 const hint=make('p',panel);
 const toggles=[],lighting=[];
 function control(id,title,type){
  const label=make('label',panel,title),input=make('input',label);
  input.type=type;input.id='nw-display-'+id;input.setAttribute('aria-label',title);
  return input;
 }
 function setting(id,title){
  const source=get(id),input=control(id,title,'checkbox');
  input.onchange=()=>{source.checked=input.checked;refresh();};
  toggles.push({id,input,source});
 }
 const terrainLabel=make('label',panel,'Terrain view'),terrain=make('select',terrainLabel);
 terrain.id='nw-display-terrain';terrain.setAttribute('aria-label','Terrain view');
 terrain.style.cssText='font:inherit;color:inherit;padding:4px 6px;border:1px solid #b9cec4;border-radius:6px;background:white';
 for(const [value,name,help] of [['relief','Relief','Show textures and cliff shadows.'],['cartographic','Cartographic','Show the shape of each level.'],['elevation','Elevation','Compare heights above and below ground.']]){
  const option=make('option',terrain,name);option.value=value;option.title=help;
 }
 terrain.onchange=refresh;
 const bands=control('elevation-bands','Elevation bands','checkbox');
 bands.onchange=()=>{changeLayer(bands.checked?'show':'hide','terrainBand');sync()};
 setting('building-labels','Building labels');
 setting('roof-detail','Roof detail');
 setting('scatter-detail','Vegetation and props');
 const verge=control('verge','Ground detail','range'),amount=make('output',verge.parentElement);
 amount.setAttribute('for',verge.id);verge.min=0;verge.max=100;verge.step=1;verge.title=vergeHelp;
 verge.onchange=()=>storeGround(vergeDensity);
 let queuedVerge=false;
 verge.oninput=()=>{
  vergeDensity=verge.valueAsNumber;showVerge(verge,amount);
  syncStudioVerge();

  if(!queuedVerge){queuedVerge=true;requestAnimationFrame(()=>{queuedVerge=false;repaint()})}
 };
 setting('road-detail','Road textures');
 setting('water-detail','Water textures');
 setting('ground-detail','Ground textures');
 const surfaceSlider=control('coverage','Ground coverage','range'),surfaceOutput=make('output',surfaceSlider.parentElement);
 surfaceOutput.setAttribute('for',surfaceSlider.id);
 surfaceSlider.min=0;surfaceSlider.max=100;surfaceSlider.step=1;surfaceSlider.title=countryHelp;
 surfaceSlider.style.width='36%';
 surfaceSlider.onchange=()=>storeGround(vergeDensity,countryCoverage);
 surfaceSlider.oninput=()=>{
  countryCoverage=surfaceSlider.valueAsNumber;readCountry(surfaceSlider,surfaceOutput);syncCountry();
  if(!queuedVerge){queuedVerge=true;requestAnimationFrame(()=>{queuedVerge=false;repaint()})}
 };
 make('h3',panel,'Building lighting');
 let overrides={};
 function light(id,title,key,type,max,suffix){
  const input=control(id,title,type);
  let output;
  if(type==='range'){
   input.min=0;input.max=max;input.step=1;
   output=make('output',input.parentElement);output.setAttribute('for',input.id);
  }
  input.oninput=()=>{
   overrides[key]=type==='checkbox'?input.checked:type==='color'?input.value:input.valueAsNumber/(key==='lightIntensity'?100:1);
   refresh();
  };
  lighting.push({input,key,output,suffix});
 }
 light('shadows','Shadows','roofShadows','checkbox');
 light('angle','Direction','lightAngle','range',360,'°');
 light('intensity','Intensity','lightIntensity','range',100,'%');
 light('color','Light color','lightColor','color');
 const footer=make('div',panel);make('small',footer,'Both ground sliders save with the map.');
 button(footer,'display-reset','Reset display',()=>{
  countryCoverage=countryDefault;syncCountry();reset();storeGround(100,countryDefault);
  if(!layers.solo&&layers.hidden.has('terrainBand'))changeLayer('show','terrainBand');
  refresh();
 });
 function reset(){
  mode.value='artistic';terrain.value='relief';overrides={};vergeDensity=100;syncStudioVerge();
  for(const {source} of toggles)source.checked=true;
 }
 function sync(){
  const physical=mode.value==='physical',values={...getLighting(),...overrides};
  for(const {b,value} of tabs)b.setAttribute('aria-pressed',String(mode.value===value));
  hint.textContent=descriptions[mode.value];
  readCountry(surfaceSlider,surfaceOutput);
  surfaceSlider.disabled=physical||terrain.value!=='relief'||!get('ground-detail').checked;
  surfaceSlider.title=surfaceSlider.disabled?'Choose Artistic or Hybrid, Relief and Ground textures to see coverage.':countryHelp;
  showVerge(verge,amount);verge.disabled=physical||!!layers.solo||!get('scatter-detail').checked;
  bands.checked=!layers.hidden.has('terrainBand');bands.disabled=!!layers.solo;
  bands.parentElement.title=layers.solo?'Exit isolation to change elevation bands.':'Show or hide the terrain terraces without changing the land.';
  for(const {input,source,id} of toggles){
   input.checked=source.checked;
   input.disabled=(id!=='building-labels'&&physical)||(id==='scatter-detail'&&!!layers.solo);
   input.parentElement.title=id==='scatter-detail'&&layers.solo?'Exit isolation to show vegetation and props.':'';
  }
  for(const {input,key,output,suffix} of lighting){
   input.disabled=physical||!get('roof-detail').checked;
   if(input.type==='checkbox')input.checked=values[key];
   else if(output){
    input.value=Math.round(values[key]*(key==='lightIntensity'?100:1));
    output.textContent=input.value+suffix;
   }else input.value=values[key];
  }
 }
 function refresh(){sync();repaint();}
 function position(){
  const top=bar.offsetTop+bar.offsetHeight+7;
  panel.style.top=top+'px';panel.style.maxHeight='calc(100% - '+(top+10)+'px)';
 }
 function open(){
  sync();panel.hidden=false;trigger.setAttribute('aria-expanded','true');position();x.focus({preventScroll:true});
 }
 function close(focus=false){
  panel.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus();
 }
 doc.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target))close();},true);
 doc.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}
 },true);
 doc.defaultView.addEventListener('resize',position);
 return {get terrainMode(){return terrain.value;},get lighting(){return overrides;},sync,reset(){close();reset();}};
}
