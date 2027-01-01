import {nwDrawArchitecture,nwRoofOptions} from './preview-architecture.js';

export function nwBuildingPlacementControls(doc,panel,anchor,repaint){
 const make=(tag,parent,text='')=>{
  const e=doc.createElement(tag);e.textContent=text;parent.append(e);return e;
 };
 const style=make('style',doc.head);
 style.textContent=`
 #nw-insert-panel.nw-building-placement{width:min(280px,calc(100% - 58px));max-width:280px!important;box-shadow:0 6px 24px #142d2a28!important}
 #nw-insert-panel.nw-building-placement>label:not(.nw-repeat),#nw-insert-panel.nw-building-placement>div[id^=nw-insert-]{display:none}
 #nw-insert-panel.nw-building-placement .bp-row{display:grid;grid-template-columns:94px minmax(0,1fr) 56px;align-items:center;gap:5px;margin:5px 0}
 #nw-insert-panel.nw-building-placement input[type=range]{width:100%;min-width:0;padding:0;margin:0;accent-color:#116d5f}
 #nw-insert-panel.nw-building-placement .bp-row input[type=number]{min-width:0;padding:4px 2px;text-align:center;border:1px solid #c6d7ce;border-radius:6px;appearance:textfield}
 #nw-insert-panel.nw-building-placement select{width:154px;padding:5px;border-color:#c6d7ce}
 #nw-insert-panel.nw-building-placement .bp-reset{font-size:11px;color:#165e53;background:#e2eee6;padding:5px 7px;margin:0}
 #nw-insert-panel.nw-building-placement .bp-reset[aria-pressed=true]{background:#106455;color:white}
 #nw-insert-panel.nw-building-placement .bp-swatches{display:flex;justify-content:space-between;align-items:center;margin:6px 0 10px}
 #nw-insert-panel.nw-building-placement .bp-chip{height:24px;width:24px;padding:0;border-radius:50%;margin:0;border:2px solid #fffdf7}
 #nw-insert-panel.nw-building-placement .bp-chip[aria-pressed=true]{outline:2px solid #164d46}
 #nw-insert-panel .bp-toggle{display:none}
 @media(max-width:760px){
  #nw-insert-panel.nw-building-placement.live-placement{max-height:calc(100% - 180px);padding:8px!important;z-index:10!important}
  #nw-insert-panel.nw-building-placement .bp-actions{position:sticky;bottom:-8px;background:#fffdf7;padding:4px 0}
  #nw-insert-panel.nw-building-placement .bp-toggle{display:inline-block;background:#e2eee6;color:#165e53}
  #nw-insert-panel.nw-building-placement.bp-folded>:not(.bp-actions){display:none!important}
  #nw-insert-panel.nw-building-placement:not(.bp-folded) #nw-insert-review{display:none}
  #nw-insert-panel.nw-building-placement.live-placement .bp-actions button{padding:8px;margin:0 4px 0 0}
 }
 #nw-insert-panel.nw-building-placement .nw-repeat{border-top:1px solid #dbe3dc;padding-top:6px}
 `;
 const body=make('section',panel);anchor.before(body);body.hidden=true;
 const actions=doc.getElementById('nw-insert-review').parentElement;
 actions.classList.add('bp-actions');
 const toggle=make('button',actions);toggle.type='button';toggle.className='bp-toggle';actions.prepend(toggle);
 function fold(closed){
  panel.classList.toggle('bp-folded',closed);panel.scrollTop=0;
  toggle.textContent=closed?'Settings':'Preview';toggle.setAttribute('aria-expanded',String(!closed));
 }
 toggle.onclick=()=>fold(!panel.classList.contains('bp-folded'));
 const ranges=[],choices={},colors=[];
 let explicitHeight=false,color=null;
 for(const [key,title,min,max,step] of [['width','Width (m)',.5,60,.5],['depth','Depth (m)',.5,60,.5],['angle','Orientation (°)',-360,360,1],['visual','Visual height',0,30,.5]]){
  const row=make('div',body);row.className='bp-row';
  const label=make('label',row,title),slider=make('input',row);
  slider.type='range';slider.id='nw-place-'+key;label.htmlFor=slider.id;
  slider.min=min;slider.max=max;slider.step=step;
  const source=key==='visual'?null:doc.getElementById('nw-insert-'+key);
  const field=make(source?'input':'output',row);
  if(source){
   field.type='number';field.step='any';field.min=source.min;if(source.max)field.max=source.max;
   field.setAttribute('aria-label',title+' value');
   slider.min=source.min;slider.step='any';
   // Preserve typed fractions and keep arrow increments relative to them.
   slider.onkeydown=e=>{
    const direction=({ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1})[e.key];
    if(!direction)return;
    e.preventDefault();
    slider.value=+(slider.valueAsNumber+direction*step).toFixed(12);
    slider.oninput();
   };
   field.oninput=()=>{source.value=field.value;slider.value=field.value;repaint();};
   field.onblur=()=>{
    if(key==='angle'&&Number.isFinite(field.valueAsNumber)){
     source.value=field.value=String(+field.valueAsNumber.toFixed(3));
    }
    repaint();
   };
  }
  slider.oninput=()=>{
   if(source)source.value=slider.value=String(+slider.valueAsNumber.toFixed(3));
   else explicitHeight=true;
   repaint();
  };
  ranges.push({slider,field,source,max});
 }
 const resetRow=make('div',body);resetRow.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px';
 make('small',resetRow,'Appearance only · metres').style.margin='0';
 const reset=make('button',resetRow,'Inherit height');reset.type='button';reset.className='bp-reset';
 reset.onclick=()=>{explicitHeight=false;repaint();};
 for(const [key,label,options] of [['profile','Roof style',['gabled','hipped','flat']],['material','Roof material',['tile','slate','thatch','stone']]]){
  const row=make('label',body,label),select=choices[key]=make('select',row);
  select.id='nw-place-'+key;
  for(const value of ['',...options])make('option',select,value?value[0].toUpperCase()+value.slice(1):'Inherit').value=value;
  select.onchange=repaint;
 }
 make('div',body,'Roof color');
 const swatches=make('div',body);swatches.className='bp-swatches';
 for(const [name,hex] of [['Inherit',null],['Clay','#ad543a'],['Ochre','#bd8941'],['Moss','#557765'],['Blue slate','#526980'],['Plum','#79576b'],['Charcoal','#43454b']]){
  const b=make('button',swatches,hex?'':'Inherit');b.type='button';b.title=name;b.setAttribute('aria-label',hex?name:'Inherit roof color');
  b.className=hex?'bp-chip':'bp-reset';if(hex)b.style.backgroundColor=hex;
  b.onclick=()=>{color=hex;repaint();};colors.push({b,hex});
 }
 function configure(enabled){
  panel.classList.toggle('nw-building-placement',enabled);body.hidden=!enabled;
  fold(enabled);
  explicitHeight=false;color=null;choices.profile.value=choices.material.value='';
 }
 function sync(inherited){
  for(const {slider,field,source,max} of ranges){
   if(source){
    const value=source.valueAsNumber;
    if(!Number.isFinite(value))continue;
    slider.max=source.max||Math.max(max,value);slider.value=source.value;
    if(doc.activeElement!==field)field.value=source.value;
   }else{
    if(!explicitHeight)slider.value=inherited?.visualHeightMetres??3;
    field.textContent=slider.value+' m';
   }
  }
  reset.setAttribute('aria-pressed',String(!explicitHeight));
  for(const {b,hex} of colors)b.setAttribute('aria-pressed',String(color===hex));
 }
 function settings(){
  if(body.hidden)return null;
  const roof={};
  if(explicitHeight)roof.visualHeightMetres=ranges[3].slider.valueAsNumber;
  for(const [key,select] of Object.entries(choices))if(select.value)roof[key]=select.value;
  if(color)roof.color=color+'ff';
  return roof;
 }
 return {configure,sync,settings};
}

export function nwDrawPlacementRoof(ctx,outer,view,document,preview,settings,displayLighting){
 const roof={...preview?.roof,...settings},lighting=document.canvas?.defaults.lighting??{};
 const area={id:preview?.id??'placement',kind:'building',polygons:[{outer,holes:[]}]};
 const architecture=nwRoofOptions({roofProfile:roof.profile,roofMaterial:roof.material,roofHeight:roof.visualHeightMetres,
  lightAngle:lighting.directionDegrees,lightIntensity:lighting.intensity,lightColor:lighting.color?.slice(0,7),roofShadows:lighting.shadows,...displayLighting});
 const options={...view,architecture,roofColor:roof.color},worldId=document.project.world.id;
 ctx.save();ctx.globalAlpha=.87;
 nwDrawArchitecture(ctx,[area],options,worldId,'shadows');
 ctx.beginPath();
 for(const [i,p] of outer.entries()){
  const x=view.width/2+(p.x-view.camera.x)*view.camera.zoom,y=view.height/2-(p.y-view.camera.y)*view.camera.zoom;
  if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
 }
 ctx.closePath();ctx.clip();nwDrawArchitecture(ctx,[area],options,worldId,'roofs');ctx.restore();
}
