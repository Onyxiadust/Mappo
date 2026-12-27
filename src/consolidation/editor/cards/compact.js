// cards · compact
import {
  nwCardNames, nwCharacterLibrary, nwCharacterMatches, nwCharacterPresets, nwElementLabel, nwInfluenceCount,
  nwPaletteShares, nwRandomCharacter,
} from "mappo:native";
import {
  terraceChoices,
} from "../../elevation/render/terrace-style.js";

export function nwCompactSelection(doc,aside,api,close){
 const get=id=>doc.getElementById('nw-'+id);
 function node(tag,cls,text){
  const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;
 }
 const box=node('section','ri-quick ri-object'),metrics=node('div','q-metrics'),body=node('div','q-body');
 const primary=node('div','q-actions'),foot=node('div','q-foot'),extra=node('div','q-actions q-extra'),message=node('div','q-note');
 message.setAttribute('role','status');box.append(metrics,body,primary,message,foot,extra);
 aside.querySelector('h2').after(box);
 let last=null,blocked=false,heading='',details=false,editingLabel=null;
 const numberFormat=new Intl.NumberFormat('en-US');
 function button(parent,text,fn,cls=''){
  const b=node('button',cls,text);b.type='button';b.onclick=fn;parent.append(b);return b;
 }
 function expand(open){
  extra.hidden=!open;more.textContent=open?'Less  ⌃':'More  ⌄';more.setAttribute('aria-expanded',String(open));
 }
 const more=button(foot,'More',()=>expand(extra.hidden));
 button(foot,'Focus',()=>api.run('focus'),'q-link');
 function detailed(open,scroll=true){
  details=open;aside.classList.toggle('ri-detail',open);
  box.hidden=open;if(scroll)aside.scrollTop=0;
 }
 const back=button(aside,'‹ Back to selection',()=>detailed(false),'q-back ri-object');
 box.after(back);
 function reset(){leaveCharacter();expand(false);detailed(false,false);}
 function action(parent,text,id,cls=''){
  const command=api.describe(id);
  if(!command?.visible)return;
  const b=button(parent,text,()=>api.run(id),cls);
  b.disabled=!command.enabled;b.title=command.reason||text;
 }
 function mapButton(parent,text,id){
  const b=button(parent,text,()=>{get(id).click();if(!get('apply').disabled||['junction-weld','water-island','water-reshape'].includes(id))close();});
  if(id==='junction-weld')b.className='q-main';
  b.disabled=blocked||get(id).disabled;
 }
 function fact(label,value){
  const item=node('div');item.append(node('small','',label),node('strong','',value));metrics.append(item);
 }
 function note(text,error=false){message.textContent=text;message.hidden=!text;message.dataset.error=String(error);}
 function field(label,control,parent=body){
  const row=node('label','q-field');row.append(node('span','',label),control);parent.append(row);
 }
 function edit(request){
  const active=doc.activeElement;
  const restore=box.contains(active)&&active.matches('input[type=range], input[type=number]');
  const error=api.apply(request);
  // Applying a card edit rebuilds its fields. Keep subsequent arrows on
  // the same control, including anonymous ranges such as Slope.
  if(restore&&!active.isConnected&&(!doc.activeElement||doc.activeElement===doc.body)){
   const next=[...box.querySelectorAll('input')].find(n=>n.type===active.type&&
    (active.id?n.id===active.id:n.getAttribute('aria-label')===active.getAttribute('aria-label')));
   next?.focus({preventScroll:true});
  }
  if(error){
   // The action bar owns review instructions and reported failures.
   if(blocked||!get('blocked-banner').hidden)note('');
   else note(error,true);
  }
  return !error;
 }
 function roofControls(id,roof){
  const setting=(key,value)=>({operation:'roof-setting',targetId:id,key,value});
  function group(title){
   const section=node('div','q-roof'),choices=node('div','q-choices');
   choices.setAttribute('role','group');choices.setAttribute('aria-label',title);
   section.append(node('strong','',title),choices);body.append(section);return choices;
  }
  function option(parent,key,title,value,active){
   const request=setting(key,value);
   const b=button(parent,title,()=>{api.cancel();if(!active)edit(request);});
   b.disabled=blocked;b.setAttribute('aria-pressed',String(active));
   b.onpointerenter=e=>{if(!blocked&&!active&&e.pointerType==='mouse'&&!e.buttons)api.preview(request);};
   b.onpointerleave=()=>api.cancel();
   return b;
  }
  for(const [key,label,values] of [['profile','Roof style',['auto','gabled','hipped','flat']],['material','Material',['auto','tile','slate','thatch','stone']]]){
   const choices=group(label);
   for(const value of values)option(choices,key,value[0].toUpperCase()+value.slice(1),value,roof[key]===value);
  }
  const colors=group('Roof color');colors.classList.add('q-colors');
  const swatches=[['Clay','#ad543a'],['Ochre','#bd8941'],['Moss','#557765'],['Blue slate','#526980'],['Plum','#79576b'],['Charcoal','#43454b']];
  for(const [name,hex] of swatches){
   const b=option(colors,'color',name,hex+'ff',roof.color===hex);
   b.title=name;b.setAttribute('aria-label',name);b.className='q-swatch';b.style.backgroundColor=hex;
   b.textContent=roof.color===hex?'✓':'';
  }
  const picker=node('input');picker.type='color';picker.value=roof.color;picker.disabled=blocked;
  picker.title='Custom roof color';picker.setAttribute('aria-label',picker.title);
  picker.oninput=()=>api.preview(setting('color',picker.value+'ff'));
  picker.onchange=()=>{
   api.cancel();
   if(picker.value!==roof.color&&!edit(setting('color',picker.value+'ff')))picker.value=roof.color;
  };
  picker.onblur=()=>{api.cancel();picker.value=roof.color;};
  colors.append(picker);
  const reset=button(colors,'Reset',()=>edit(setting('color',null)));
  reset.title='Use the inherited roof color or material default';reset.disabled=blocked||!roof.custom;
 }
 const characterIcons={
  color:'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0C19 10 14 6 12 2ZM9 14a3 3 0 0 0 3 3',
  profile:'M2 13 12 4l10 9M5 11v9h14v-9',
  material:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  visualHeightMetres:'M12 3v18m-5-13 5-5 5 5M7 16l5 5 5-5'
 };
 function characterIcon(key){
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',characterIcons[key]);svg.append(path);return svg;
 }
 const characterPage=node('div','q-body q-palette');
 characterPage.hidden=true;box.append(characterPage);
 let paletteTarget=null,paletteKey=null;
 function leaveCharacter(){
  paletteTarget=paletteKey=null;characterPage.hidden=true;box.classList.remove('q-painting');
 }
 const library=nwCharacterLibrary(()=>doc.defaultView.localStorage);
 let personal=false,lastPresetClick=null;
 function presetMenu(section,id,kind,count,settings,local,hint){
  const enter=button(section,'Presets ›',()=>{personal=false;paletteTarget=id;paletteKey='presets';open();aside.scrollTop=0;},'q-link q-presets');
  enter.disabled=blocked;enter.title='Preview roof and height combinations or save your own.';
  if(paletteTarget===id&&paletteKey==='presets'&&!blocked)open();
  function open(){
   box.classList.add('q-painting');characterPage.hidden=false;characterPage.replaceChildren();
   const head=node('div','q-line q-character-head'),tabs=node('div','q-choices q-modes'),list=node('div','q-presets-list');
   const back=button(head,'‹ Back',()=>{api.cancel();leaveCharacter();note(hint);enter.focus();},'q-link');
   back.setAttribute('aria-label','Back to '+kind);back.title='Back to appearance · Esc';
   head.append(node('strong','','Presets'),node('small','',count+' building'+(count===1?'':'s')));
   const feedback=node('small');feedback.setAttribute('role','status');
   const help=personal?'Saved in this browser. Inherited fields stay inherited in the preset.':'Hover to preview. Click to apply. Individual edits stay in place.';
   feedback.textContent=settings.influence===0?'Regional influence is 0%. Increase it to see changes.':help;
   for(const label of ['Built-in','My presets']){
    const own=label==='My presets';
    const b=button(tabs,label,()=>{api.cancel();personal=own;open();});
    b.setAttribute('aria-pressed',String(personal===own));
   }
   characterPage.append(head,tabs);
   function choice(parent,name,getSettings,cls){
    const b=button(parent,name,()=>{},cls);
    b.setAttribute('aria-label',name);
    const request=()=>({operation:'character-setting',targetId:id,key:'preset',value:getSettings()});
    const preview=()=>{
     try{api.preview(request());}
     catch{api.cancel();feedback.textContent='This preset cannot be previewed.';}
    };
    // Rebuilding the menu after Apply can fire pointerenter without movement.
    b.onpointerenter=e=>{
     if(lastPresetClick&&lastPresetClick.x===e.clientX&&lastPresetClick.y===e.clientY)return;
     lastPresetClick=null;
     if(e.pointerType==='mouse'&&!e.buttons)preview();
    };
    b.onpointerleave=()=>{lastPresetClick=null;api.cancel();};
    b.onfocus=()=>{if(b.matches(':focus-visible'))preview();};
    b.onblur=()=>api.cancel();
    b.onclick=e=>{
     lastPresetClick=e.detail?{x:e.clientX,y:e.clientY}:null;
     api.cancel();
     try{
      const q=request();
      if(nwCharacterMatches(settings,q.value)){feedback.textContent='Already applied.';return;}
      const error=api.apply(q);
      const message=characterPage.querySelector('[role=status]');
      if(message)message.textContent=error||(settings.influence===0?'Applied at 0% influence.':name==='Randomize'?'New combination applied. Undo restores the previous look.':name+' applied.');
     }catch{feedback.textContent='This preset could not be applied.';}
    };
    return b;
   }
   function add(row){
    const line=node('div','q-preset-line');
    let resolved;
    const read=()=>resolved??=personal?api.checkedPreset(id,row.settings):row.settings;
    const b=choice(line,row.name,read,'q-preset');
    const selected=nwCharacterMatches(settings,row.settings);
    b.setAttribute('aria-pressed',String(selected));
    const dots=node('span','q-samples');
    const colors=row.settings.color;
    if(Array.isArray(colors))for(const entry of colors.filter(c=>c?.weight!==0).slice(0,4)){
     if(!/^#[a-f0-9]{6}ff$/.test(entry?.value))continue;
     const dot=node('i');dot.style.background=entry.value.slice(0,7);dots.append(dot);
    }
    const parts=[];
    for(const k of ['profile','material']){
     const mix=row.settings[k];
     if(Array.isArray(mix)&&mix.length&&mix.every(r=>typeof r?.value==='string')){
      const top=mix.reduce((a,c)=>(a.weight??1)>=(c.weight??1)?a:c).value;
      parts.push(top.charAt(0).toUpperCase()+top.slice(1));
     }
    }
    const height=row.settings.visualHeightMetres;
    if(Number.isFinite(height?.value))parts.push(height.value+(height.variation?' ± '+height.variation:'')+' m');
    const title=node('strong','',row.name);
    b.replaceChildren(title,dots,node('small','',parts.join(' · ')||'Roof colors'));
    if(personal){
     const remove=button(line,'×',()=>{
      if(remove.textContent==='×'){remove.textContent='Delete';return;}
      try{library.remove(row);open();}catch{feedback.textContent='Browser storage is unavailable.';}
     },'q-link');
     remove.setAttribute('aria-label','Delete '+row.name);
     remove.onblur=()=>{remove.textContent='×';};
    }
    list.append(line);
   }
   if(personal){
    const saveLine=node('div','q-preset-line'),input=node('input');
    input.type='text';input.placeholder='Name this look';input.setAttribute('aria-label','Preset name');
    input.disabled=!local;saveLine.append(input);
    const save=button(saveLine,'Save current',()=>{
     try{
      if(!library.save(input.value,settings)){feedback.textContent='Choose a unique preset name.';return;}
      open();characterPage.querySelector('.q-presets-list').lastElementChild?.scrollIntoView({block:'nearest'});
     }catch{feedback.textContent='Cannot save presets in this browser.';}
    },'q-main');
    save.disabled=!local;
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click();}};
    characterPage.append(saveLine);
    if(!local)feedback.textContent='Choose an appearance setting before saving a preset.';
    try{library.read().forEach(add);}catch{feedback.textContent='Could not read this browser’s presets.';}
    if(!list.children.length)list.append(node('small','','No saved presets yet.'));
   }else{
    nwCharacterPresets().forEach(add);
    let random;
    const roll=choice(characterPage,'Randomize',()=>random??=nwRandomCharacter(),'q-main');
    roll.title='Mix roof colors, styles, materials and visual height. Keep regional influence.';
   }
   characterPage.append(list,feedback);
  }
 }
 function characterMenu(id,count,kind,hint){
  const settings=api.character(id);
  const local=Object.keys(characterIcons).some(k=>settings[k]);
  const section=node('div','q-foot q-appearance'),rows=node('div','q-character-rows');
  section.append(node('strong','','Appearance'));
  presetMenu(section,id,kind,count,settings,local,hint);
  const reset=button(section,'Inherit all',()=>edit({operation:'character-setting',targetId:id,key:'all'}),'q-link');
  reset.disabled=blocked||!local;
  reset.title='Clear all four appearance settings here. Individual building edits stay in place.';
  rows.setAttribute('role','group');rows.setAttribute('aria-label','Appearance');
  body.append(section,rows);
  for(const [key,title,presets] of [
   ['color','Roof color',['#ad543aff','#bd8941ff','#557765ff','#526980ff','#79576bff','#43454bff']],
   ['profile','Roof style',['gabled','hipped','flat']],
   ['material','Material',['tile','slate','thatch','stone']],
   ['visualHeightMetres','Visual height']
  ])characterRow(rows,id,count,kind,hint,key,title,presets,settings[key]);
  if(kind==='region'&&local)regionInfluence(id,count,settings.influence??100);
 }
 function regionInfluence(id,count,saved){
  const control=node('div','q-influence'),line=node('div','q-foot'),label=node('label','','Regional influence');
  const range=node('input'),readout=node('output'),total=node('small');
  range.type='range';range.id='nw-region-influence';range.min=0;range.max=100;range.step=1;
  range.disabled=blocked;label.htmlFor=range.id;
  control.title='How many buildings use this region’s settings. The rest inherit their appearance. Individual overrides always win.';
  line.append(label,total,readout);control.append(line,range);body.append(control);
  const request=value=>({operation:'character-setting',targetId:id,key:'influence',value});
  let draft=saved;
  function display(value){
   const n=nwInfluenceCount(count,value);
   draft=value;range.value=value;
   total.textContent=n+' of '+count;
   readout.textContent=value+'%';
   range.setAttribute('aria-valuetext',value+'%, '+n+' of '+count+' buildings');
  }
  function cancel(){api.cancel();display(saved);}
  display(saved);
  range.oninput=()=>{
   display(Math.round(range.valueAsNumber));
   api.preview(request(draft));
  };
  range.onchange=()=>{
   const focus=doc.activeElement===range;
   if(draft===saved||!edit(request(draft)))cancel();
   if(focus)get('region-influence')?.focus({preventScroll:true});
  };
  range.onpointercancel=cancel;
  range.onkeydown=e=>{
   if(e.key==='Escape'&&draft!==saved){e.preventDefault();e.stopPropagation();cancel();}
  };
 }
 function heightControls(tabs,controls,feedback,kind,saved,mode,request,commit){
  const varied=mode==='Varied';
  const limit=h=>Math.min(h,30-h);
  for(const label of ['Inherit','Uniform','Varied']){
   const b=button(tabs,label,()=>{
    if(label===mode)return;
    const value=saved?.value??6;
    if(label==='Inherit')commit(undefined);
    else if(label==='Uniform')commit({value});
    else commit({value,variation:Math.min(2,limit(value))});
   });
   b.setAttribute('aria-pressed',String(label===mode));
  }
  if(!saved){
   feedback.textContent=kind==='region'?'Uses the settlement height when available.':'Keeps the existing visual heights.';
   return;
  }
  const fields=[];
  function field(label,id,max){
   const line=node('div','q-foot'),slider=node('input'),out=node('output');
   const caption=node('label','',label);caption.htmlFor=id;
   slider.id=id;slider.type='range';slider.min=0;slider.max=max;slider.step=.5;
   slider.setAttribute('aria-label',label+' in metres');
   line.append(caption,out);controls.append(line,slider);
   fields.push({slider,out});
   return slider;
  }
  const height=field(varied?'Average height':'Height','nw-character-height',30);
  const spread=varied?field('Variation','nw-character-variation',limit(saved.value)):null;
  const bounds=node('div','q-note');
  if(varied)controls.append(bounds);
  feedback.textContent=api.roofHint()||'Changes shadows only. Individual height overrides stay in place.';
  let draft=saved;
  function display(next){
   fields.forEach(({slider,out},i)=>{
    const value=i?next.variation:next.value;
    if(i){slider.max=limit(next.value);slider.disabled=!limit(next.value);}
    slider.value=value;
    out.textContent=(i?'± ':'')+value+' m';
    slider.setAttribute('aria-valuetext',out.textContent);
   });
   if(varied){
    const lo=Number((next.value-next.variation).toFixed(4)),hi=Number((next.value+next.variation).toFixed(4));
    bounds.textContent=lo===hi?'All eligible buildings · '+lo+' m':'Visual height range · '+lo+'–'+hi+' m';
   }
  }
  function cancel(){api.cancel();draft=saved;display(saved);}
  for(const {slider} of fields){
   slider.oninput=()=>{
    const value=slider===height?height.valueAsNumber:saved.value;
    draft={value};
    if(varied)draft.variation=slider===spread?spread.valueAsNumber:Math.min(saved.variation,limit(value));
    display(draft);api.preview(request(draft));
   };
   slider.onchange=()=>{
    const focused=doc.activeElement===slider;
    commit(draft);
    if(focused)doc.getElementById(slider.id)?.focus({preventScroll:true});
   };
   slider.onpointercancel=cancel;
   slider.onkeydown=e=>{if(e.key==='Escape'&&draft!==saved){e.preventDefault();e.stopPropagation();cancel();}};
  }
  display(saved);
 }
 function characterRow(rows,id,count,kind,hint,key,title,presets,saved){
  const isColor=key==='color',name=value=>value[0].toUpperCase()+value.slice(1);
  const isHeight=key==='visualHeightMetres';
  const mode=!saved?'Inherit':isHeight?(saved.variation===undefined?'Uniform':'Varied'):saved.length===1?'Uniform':'Weighted';
  // Show missing options at zero without rewriting a saved partial mix.
  const choices=mode==='Weighted'&&!isColor?
   presets.map(value=>saved.find(c=>c.value===value)??{value,weight:0}):saved;
  const row=button(rows,title,()=>{paletteTarget=id;paletteKey=key;open();aside.scrollTop=0;characterPage.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});},'q-line q-palette-row');
  row.dataset.character=key;
  row.prepend(characterIcon(key));
  row.dataset.inherited=String(!saved);
  row.disabled=blocked;
  const badge=node('span','q-samples');
  if(isColor)for(const c of (choices??[]).filter(c=>c.weight!==0).slice(0,5)){
   const dot=node('i');dot.style.background=c.value.slice(0,7);badge.append(dot);
  }
  let summary=mode;
  if(isHeight&&saved)summary=saved.value+(saved.variation?' ± '+saved.variation:'')+' m';
  else if(!isColor&&mode==='Uniform')summary=name(choices[0].value);
  const arrow=node('span','q-chevron','›');arrow.setAttribute('aria-hidden','true');
  badge.append(node('span','',summary),arrow);row.append(badge);
  if(mode==='Weighted'){
   const shares=nwPaletteShares(choices.map(c=>c.weight??1));
   row.title=choices.map((c,i)=>(isColor?c.value.slice(0,7):name(c.value))+' '+shares[i]+'%').join(' · ');
  }else row.title=title+' · '+summary;
  if(paletteTarget===id&&paletteKey===key&&!blocked)open();
  function open(){
   box.classList.add('q-painting');characterPage.hidden=false;characterPage.replaceChildren();
   const head=node('div','q-line q-character-head'),tabs=node('div','q-choices q-modes'),controls=node('div','q-body');
   const feedback=node('small');
   feedback.setAttribute('role','status');
   characterPage.append(head,tabs,controls,feedback);
   tabs.setAttribute('role','group');tabs.setAttribute('aria-label',title+' mode');
   const back=button(head,'‹ Back',()=>{api.cancel();leaveCharacter();note(hint);row.focus();},'q-link');
   back.setAttribute('aria-label','Back to '+kind);back.title='Back to appearance · Esc';
   head.append(node('strong','',title),node('small','',count+' building'+(count===1?'':'s')));
   const request=value=>({operation:'character-setting',targetId:id,key,value});
   function commit(value){
    api.cancel();
    if(JSON.stringify(value)===JSON.stringify(choices))return;
    const scroll=characterPage.querySelector('.q-mix')?.scrollTop;
    const active=doc.activeElement;
    const label=characterPage.contains(active)?active.getAttribute('aria-label'):null;
    const focusMode=tabs.contains(active);
    const error=api.apply(request(value));
    if(error){open();characterPage.querySelector('[role=status]').textContent=error;return;}
    const list=characterPage.querySelector('.q-mix');
    if(list&&scroll)list.scrollTop=scroll;
    const next=focusMode?characterPage.querySelector('.q-modes [aria-pressed=true]'):
     label?[...characterPage.querySelectorAll('[aria-label]')].find(n=>n.getAttribute('aria-label')===label):null;
    next?.focus({preventScroll:true});
   }
   if(isHeight)return heightControls(tabs,controls,feedback,kind,saved,mode,request,commit);
   const first=choices?.find(c=>(c.weight??1)>0)?.value??presets[0];
   for(const label of ['Inherit','Uniform','Weighted']){
    const b=button(tabs,label,()=>{
     if(label===mode)return;
     if(label==='Inherit')commit(undefined);
     else if(label==='Uniform')commit([{value:first}]);
     else if(!isColor)commit(presets.map(value=>({value})));
     else commit([first,...presets.filter(c=>c!==first)].slice(0,5).map((value,i)=>({value,weight:[50,30,20,0,0][i]})));
    });
    b.setAttribute('aria-pressed',String(label===mode));
   }
   feedback.textContent=mode==='Inherit'?(kind==='region'?'Uses the settlement setting when available.':'Uses existing building settings.'):'Individual building overrides stay in place.';
   if(!choices)return;
   const colorNames=['Clay','Ochre','Moss','Blue slate','Plum','Charcoal'];
   function picker(parent,i){
    const input=node('input');input.type='color';input.value=choices[i].value.slice(0,7);
    input.title=mode==='Uniform'?'Custom roof color':'Palette color '+(i+1);
    input.setAttribute('aria-label',input.title);
    const next=()=>choices.map((c,j)=>j===i?{...c,value:input.value+'ff'}:c);
    const duplicate=()=>choices.some((c,j)=>j!==i&&c.value===input.value+'ff');
    input.oninput=()=>duplicate()?api.cancel():api.preview(request(next()));
    input.onchange=()=>{
     if(duplicate()){api.cancel();input.value=choices[i].value.slice(0,7);feedback.textContent='That color is already in the mix.';return;}
     commit(next());
    };
    input.onblur=()=>{api.cancel();input.value=choices[i].value.slice(0,7);};
    parent.append(input);
   }
   if(mode==='Uniform'){
    const strip=node('div',isColor?'q-choices q-colors':'q-choices');controls.append(strip);
    presets.forEach((value,i)=>{
     const b=button(strip,isColor?(first===value?'✓':''):name(value),()=>commit([{value}]),isColor?'q-swatch':'');
     if(isColor)b.style.background=value.slice(0,7);
     b.title=isColor?colorNames[i]:name(value);
     b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(first===value));
     b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!e.buttons)api.preview(request([{value}]));};
     b.onpointerleave=()=>api.cancel();
    });
    if(isColor)picker(strip,0);
    return;
   }
   const mix=node('div','q-foot'),list=node('div','q-body q-mix');
   mix.append(node('strong','','Mix'));
   button(mix,'Equal weights',()=>commit(choices.map(({value})=>({value}))),'q-link');
   controls.append(mix,list);
   const weights=choices.map(c=>c.weight??1),ranges=[],outputs=[];
   let draft=choices;
   function display(values){
    values.forEach((w,i)=>{ranges[i].value=w;outputs[i].textContent=w+'%';});
   }
   const initial=nwPaletteShares(weights);
   function cancel(){api.cancel();draft=choices;display(initial);}
   choices.forEach((c,i)=>{
    const line=node('div','q-weight'),range=node('input'),out=node('output');
    range.type='range';range.min=0;range.max=100;range.step=1;
    range.setAttribute('aria-label',(isColor?'Color '+(i+1):name(c.value))+' weight');ranges.push(range);outputs.push(out);
    if(isColor){
     picker(line,i);
     const label=node('span','q-ink',colorNames[presets.indexOf(c.value)]??c.value.slice(0,7));
     label.title=c.value.slice(0,7);line.append(label);
    }
    else{line.classList.add('q-named');line.append(node('span','',name(c.value)));}
    line.append(range,out);
    if(isColor){
     const remove=button(line,'×',()=>{
      const rest=choices.filter((_,j)=>i!==j);
      commit(rest.length===1||rest.every(r=>r.weight===0)?rest.map(({value})=>({value})):rest);
     },'q-link');
     remove.setAttribute('aria-label','Remove color '+(i+1));
    }
    range.oninput=()=>{
     const values=nwPaletteShares(weights,i,Number(range.value));
     display(values);
     draft=choices.map(({value},j)=>({value,weight:values[j]}));
     api.preview(request(draft));
    };
    range.onchange=()=>commit(draft);
    range.onpointercancel=cancel;
    range.onkeydown=e=>{if(e.key==='Escape'&&draft!==choices){e.preventDefault();e.stopPropagation();cancel();}};
    list.append(line);
   });
   display(initial);
   if(!isColor)return;
   const add=button(controls,'+ Add color',()=>{
    const used=new Set(choices.map(c=>c.value));
    let value=presets.find(c=>!used.has(c));
    for(let k=0;!value;k++){
     const hex='#'+((0x887766+k*0x193753)%0x1000000).toString(16).padStart(6,'0')+'ff';
     if(!used.has(hex))value=hex;
    }
    commit([...choices,{value,weight:weights.reduce((a,b)=>a+b,0)/weights.length}]);
    const last=characterPage.querySelector('.q-weight:last-child input[type=color]');
    last?.scrollIntoView({block:'nearest'});
   });
   add.disabled=choices.length>=32;
  }
 }
 function numeric(label,value,min,max,step,unit,request,id,readout=()=>{},parent=body,precision=step){
  const line=node('div','q-line'),slider=node('input'),number=node('input'),entry=node('span','q-number');
  slider.type='range';slider.min=min;slider.max=max;slider.step=precision;slider.value=value;
  if(id)slider.id=id;
  slider.setAttribute('aria-label',label+' in '+(unit==='%'?'percent':'metres'));
  number.type='number';number.step='any';number.value=value;number.setAttribute('aria-label',label);
  const down=button(line,'−',()=>bump(-1)),up=button(line,'+',()=>bump(1));
  down.setAttribute('aria-label','Decrease '+label);up.setAttribute('aria-label','Increase '+label);
  entry.append(number,' '+unit);line.insertBefore(entry,up);field(label,line,parent);parent.append(slider);
  for(const control of [slider,number,down,up])control.disabled=blocked;
  function resetField(){api.cancel();slider.value=number.value=value;readout(value);}
  // Firefox may send one more input/change on mouse release after
  // Escape. Ignore that gesture until a new visual-height edit starts.
  const visual=id==='nw-building-height-range';
  let canceled=false;
  if(visual)slider.onpointerdown=()=>{canceled=false;};
  function change(){
   const next=number.valueAsNumber;
   if(next===value){resetField();return;}
   if(!Number.isFinite(next)||next<min||next>max){resetField();note('Enter a value between '+min+' and '+max+' '+unit+'.',true);return;}
   if(!edit(request(next)))resetField();
  }
  function bump(sign){number.value=Math.min(max,Math.max(min,Number((value+step*sign).toFixed(4))));change();}
  slider.oninput=()=>{
   if(canceled){resetField();return;}
   number.value=slider.value;readout(+slider.value);api.preview(request(+slider.value));
  };
  number.oninput=()=>{slider.value=number.value;};
  number.onchange=change;
  slider.onchange=()=>canceled?resetField():change();
  slider.onpointercancel=()=>{canceled=visual;resetField();};
  number.onkeydown=slider.onkeydown=e=>{
   if(visual&&e.target===slider){
    if(e.key==='Escape')canceled=true;
    else if(/^(Arrow(Up|Right|Down|Left)|Home|End|PageUp|PageDown)$/.test(e.key))canceled=false;
   }
   if(precision!==step&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&
     (e.target===slider||['ArrowUp','ArrowDown'].includes(e.key))){
    e.preventDefault();e.stopPropagation();
    bump(e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1);return;
   }
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();resetField();}
   if(e.key==='Enter'&&e.target===number){e.preventDefault();number.blur();}
  };
 }
 function render(info,roots,review){
  const kind=info?.kind,group=roots.length>1;
  const active=group||!!nwCardNames[kind];
  aside.classList.toggle('ri-simple',active);
  if(!active){leaveCharacter();box.hidden=true;last=null;return '';}
  box.hidden=details;
  // Label change fires during focus transfer, before the next click.
  // Leave the controls mounted while this same-building edit commits.
  if(editingLabel&&info?.id===editingLabel&&!group){
   if(!review){last=roots;heading=nwElementLabel(kind,info.payload);}
   return heading;
  }
  if(last===roots&&blocked===!!review)return heading;
  last=roots;blocked=!!review;
  for(const item of [metrics,body,primary,extra])item.replaceChildren();
  const p=info?.payload,g=info?.geometry,id=info?.id;
  if(group||paletteTarget!==id)leaveCharacter();
  else if(blocked){characterPage.hidden=true;box.classList.remove('q-painting');}
  const {area,length,perimeter,roads,level,buildings}=group||kind==='building'?{}:api.summary();
  const fmt=n=>numberFormat.format(Number(n.toFixed(2)));
  const areaText=n=>n>=1000000?fmt(n/1000000)+' km²':n>=10000?fmt(n/10000)+' ha':fmt(n)+' m²';
  heading=group?roots.length+' selected':nwElementLabel(kind,p);
  let hint='';
  const shape=text=>{const b=button(primary,text,api.vertices,'q-main');b.disabled=blocked||!api.describe('vertices')?.enabled;};
  metrics.classList.toggle('q-census',buildings!==undefined);
  if(group){
   const kinds=new Set(roots.map(e=>e.kind));fact('Objects',roots.length+'');fact('Types',String(kinds.size));
   action(primary,'Copy selection','copy','q-main');action(primary,'Clear selection','clear');
   hint='Shift-click to add or remove an object.';
  }else if(kind==='junction'){
   fact('Connected roads',String(roads));fact('Position',fmt(g.position.x)+', '+fmt(g.position.y)+' m');
   mapButton(primary,'Join junctions','junction-weld');
   if(roads===2)mapButton(primary,'Merge roads','road-merge');
   hint='Pick a second junction on the map to join them.';
  }else if(kind==='bridgeSpan'){
   const w=get('bridge-simple-width'),l=get('bridge-length'),style=node('select');
   for(const key of ['wood','stone','iron']){const o=node('option','',key[0].toUpperCase()+key.slice(1));o.value=key;style.append(o);}
   style.value=p.appearance||'wood';style.disabled=blocked;
   style.onchange=()=>{if(!edit({operation:'bridge-customize',targetId:id,appearance:style.value}))style.value=p.appearance||'wood';};
   field('Material',style);
   const bridge=(key,n)=>({operation:'bridge-customize',targetId:id,[key]:n});
   numeric('Deck width',p.deckWidth,+w.min,Math.max(24,Math.ceil(p.deckWidth*2)),.25,'m',n=>bridge('deckWidth',n));
   if(!l.disabled)numeric('Length',+l.value,.01,Math.max(+l.max,+l.value),.25,'m',n=>bridge('length',n));
   else fact('Length',fmt(+l.value)+' m');
   hint='Drag round ends for length or square handles for width.';
  }else if(kind==='accessPath'){
   fact('Length',fmt(length)+' m');fact('Width',fmt(p.width)+' m');
   shape('Edit path');hint='In vertex mode, click + along the path to add a bend.';
  }else if(kind==='building'){
   const name=node('input');name.type='text';name.maxLength=80;name.placeholder='Add a map label';name.value=p.label||'';name.disabled=blocked;
   let savedLabel=name.value;
   name.onchange=()=>{
    const label=name.value.trim();
    if(label!==savedLabel){
     editingLabel=id;
     try{if(edit({operation:'building-label',targetId:id,label}))savedLabel=label;}
     finally{editingLabel=null;}
    }
    name.value=savedLabel;
   };
   name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();name.blur();}if(e.key==='Escape'){e.stopPropagation();name.value=savedLabel;}};
   field('Label',name);
   const snap=node('input');snap.type='checkbox';snap.id='nw-smart-snap';snap.checked=api.smartSnap();
   snap.onchange=()=>api.setSmartSnap(snap.checked);
   field('Smart snap',snap);
   snap.parentElement.title='Align buildings while moving or rotating. Hold Alt to bypass for this drag.';
   hint=api.roofHint();
   const roof=api.roofSettings();
   roofControls(id,roof);
   numeric('Visual height',roof.height,0,30,.5,'m',value=>({operation:'roof-setting',targetId:id,key:'visualHeightMetres',value}),'nw-building-height-range');
   if(p.assetDefinitionId){
    action(primary,'Detach to edit','detach-stamp','q-main');
    const locked=node('div','q-physical');
    locked.append(node('strong','','Physical height · '+fmt(p.height)+' m'),node('div','','Detach the stamp to edit physical height.'));
    extra.append(locked);
    hint=hint||'Linked to a stamp. Visual height applies to this building only.';
   }else{
    const physical=node('div','q-body q-physical');extra.append(physical);
    numeric('Physical height',p.height,Math.min(.5,p.height),Math.max(30,Math.ceil(p.height)),.5,'m',height=>({operation:'building-height',targetId:id,height}),'nw-physical-height-range',undefined,physical);
    physical.append(node('small','','Stored in building data. Does not change the roof or shadow.'));
    shape('Edit footprint');
   }
   action(primary,'Survey property','property');action(extra,'Save as stamp','create-stamp');
   if(p.functionalClass==='access-required')action(extra,'Edit entrance','frontage');
  }else if(kind==='terrainBand'){
   fact('Name',p.name||'Terrain band');fact('Area',areaText(area));
   const relative=node('strong'),relativeBox=node('div');
   relativeBox.append(node('small','','From base'),relative);metrics.append(relativeBox);
   const showRise=value=>{const rise=Math.round((value-base)*1000)/1000;relative.textContent=(rise>0?'+':'')+rise+' m'};
   const base=level-p.deltaMm/1000;showRise(level);
   numeric('Elevation',level,Math.max(-100000,Math.floor(level-50)),Math.min(100000,Math.ceil(level+50)),1,'m',n=>({operation:'terrain-height',targetId:id,deltaMm:Math.round((n-base)*1000)}),null,showRise,body,.001);
   {
    const slider=node('input'),line=node('div'),value=node('strong'),ends=node('div');
    line.style.cssText=ends.style.cssText='display:flex;align-items:center;justify-content:space-between';
    line.append(node('span','','Slope'),value);
    ends.style.cssText+=';font-size:11px;color:#526962';
    ends.append(node('span','','Gentle'),node('span','','Cliff'));
    slider.type='range';slider.min=0;slider.max=100;slider.step=1;
    slider.setAttribute('aria-label','Slope');slider.disabled=blocked;
    let prior=p.slopePercent??100;
    slider.value=prior;
    function describe(){
     const n=+slider.value,text=n===100?'Cliff':n>=60?'Steep':n>=28?'Moderate':'Gentle';
     value.textContent=text+' · '+n+'%';
     slider.setAttribute('aria-valuetext',value.textContent);
    }
    const request=()=>({operation:'terrain-slope',targetId:id,slopePercent:+slider.value});
    function resetSlope(){api.cancel();slider.value=prior;describe()}
    slider.oninput=()=>{describe();api.preview(request())};
    slider.onchange=()=>{
     if(+slider.value===prior||!edit(request()))resetSlope();
     else prior=+slider.value;
    };
    slider.onpointercancel=resetSlope;
    slider.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();resetSlope()}};
    describe();body.append(line,slider,ends);
   }
   const mountain=api.mountain(id);
   if(mountain){
    const label=node('label','','Mountain texture'),style=node('select');
    label.style.cssText='display:grid;gap:5px;margin:6px 0';
    style.style.cssText='width:100%;min-width:0';
    style.setAttribute('aria-label','Mountain texture');
    for(const [key,name,hint] of terraceChoices){
     const o=node('option','',name);o.value=key;o.title=hint;style.append(o);
    }
    const amount=node('input'),line=node('div'),percent=node('strong');
    line.style.cssText='display:flex;justify-content:space-between;align-items:center';
    line.append(node('span','','Weathering'),percent);
    amount.type='range';amount.min=0;amount.max=100;amount.step=1;
    amount.setAttribute('aria-label','Weathering');
    amount.title='Smooth at 0%, full texture at 100%';
    style.disabled=amount.disabled=blocked;
    let saved=mountain;
    function readout(){percent.textContent=amount.value+'%';amount.setAttribute('aria-valuetext',percent.textContent)}
    function display(){style.value=saved.texture;amount.value=saved.weathering;readout()}
    function request(){return {operation:'mountain-setting',targetId:id,value:{texture:style.value,weathering:+amount.value}}}
    function reset(){api.cancel();display()}
    function commit(){
     const q=request();
     if(q.value.texture===saved.texture&&q.value.weathering===saved.weathering)return reset();
     if(edit(q))saved=q.value;
     display();
    }
    style.onchange=commit;
    amount.oninput=()=>{readout();api.preview(request())};
    amount.onchange=commit;
    amount.onpointercancel=reset;
    amount.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();reset()}};
    display();label.append(style);
    body.append(label,line,amount);
   }
   shape('Edit contour');
   const duplicate=button(primary,'Duplicate',()=>api.duplicateTerrain(id));
   duplicate.disabled=blocked;duplicate.title='Place a copy of this outline and all its inner levels.';
   action(extra,'Review deletion','retire','q-danger');
   hint='Drag the curved arrow to rotate or a corner to resize. Inner levels move with this one.';
  }else{
   const water=kind==='waterBody';
   if(buildings!==undefined)fact('Buildings',String(buildings));
   if(water&&p.name)fact('Name',p.name);
   fact('Area',areaText(area));if(!water||!p.name)fact('Perimeter',fmt(perimeter)+' m');
   if(water){
    shape(p.waterKind==='river'?'Edit banks':'Edit shoreline');
    mapButton(primary,'Add island','water-island');mapButton(extra,'Redraw outline','water-reshape');
   }else{
    shape('Edit boundary');if(kind==='parcel')action(primary,'Survey property','property');
   }
   hint='In vertex mode, click + on an edge to add a vertex.';
   if(buildings!==undefined){
    primary.querySelector('button').title=hint;
    hint='';
    characterMenu(id,buildings,kind,hint);
   }
  }
  if(kind!=='terrainBand'){action(extra,'Copy','copy');action(extra,'Duplicate','duplicate');}
  button(extra,'All controls',()=>detailed(true));
  if(kind!=='terrainBand')action(extra,'Review deletion','retire','q-danger');
  note(blocked?'':hint);
  return heading;
 }
 return {render,reset,back(){
  if(characterPage.hidden)return false;
  characterPage.querySelector('.q-character-head button').click();return true;
 }};
}
