 const finish=row('r17'),buttons=new Map(),group=row('r17-grid'),wl=row('rline');
 const wear=make('input'),readWear=make('output'),wlText=make('label','Weathering');
 finish.id='nw-road-finish';group.setAttribute('role','group');group.setAttribute('aria-label','Road surface');
 wear.id=wlText.htmlFor='nw-road-weathering';wear.type='range';wear.min='0';wear.max='100';wear.step='1';
 wear.dataset.hint='Adds worn patches, cracks and traces of grass to the road surface.';
 wear.title=wear.dataset.hint;
 wl.append(wlText,readWear);
 const surfaceLabel=row('rline'),surfaceName=make('span');
 surfaceLabel.append(make('strong','Surface'),surfaceName);
 finish.append(surfaceLabel,group,wl,wear);tip.before(finish);
 let finishId=null,draftId=null,activeFinish='auto';
 const finishRequest=(surface=activeFinish)=>({operation:'road-finish',targetId:finishId,value:{surface,weathering:+wear.value}});
 function updateWear(){
  readWear.textContent=wear.value+'%';wear.setAttribute('aria-valuetext',readWear.textContent);
 }
 function refreshFinish(id,blocked){
  finishId=id;
  const current=selectionCard.roadFinish(id);
  finish.hidden=!current;
  if(!current)return;
  activeFinish=current.surface;
  const surface=current.surface;
  surfaceName.textContent=surface==='auto'?current.display:r17Names[surface];
  if(draftId!==id||blocked){draftId=null;wear.value=current.weathering;updateWear()}
  wear.disabled=!!blocked||surface==='auto'&&current.custom;
  wear.title=wear.disabled&&current.custom?'Choose a road surface to replace the custom material.':wear.dataset.hint;
  for(const [key,b] of buttons){
   b.disabled=!!blocked;
   b.setAttribute('aria-pressed',String(surface===key));
   r17Thumbnail(b.firstChild,key);
  }
 }
 function applyFinish(request){
  draftId=null;
  const msg=selectionCard.apply(request);
  if(!road.hidden)refreshFinish(finishId,false);
  widthNote(msg);
 }
 for(const [key,label] of Object.entries(r17Names)){
  const b=make('button'),tile=make('canvas');
  b.type='button';b.dataset.surface=key;b.dataset.hint=r17Hints[key];b.title=r17Hints[key];
  tile.setAttribute('aria-hidden','true');
  b.append(tile,make('span',key==='auto'?'Auto':key==='classic'?'Original':label));
  b.onclick=()=>{if(key!==activeFinish)applyFinish(finishRequest(key))};
  group.append(b);buttons.set(key,b);
 }
 wear.oninput=()=>{draftId=finishId;updateWear();selectionCard.preview(finishRequest())};
 wear.onchange=()=>{if(draftId===finishId)applyFinish(finishRequest())};
 function cancelFinish(){
  if(!draftId)return;
  draftId=null;selectionCard.cancel();refreshFinish(finishId,false);
 }
 wear.onpointercancel=cancelFinish;
 wear.onkeydown=e=>{if(e.key==='Escape'&&draftId){e.preventDefault();e.stopPropagation();cancelFinish()}};
