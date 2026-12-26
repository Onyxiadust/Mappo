// cards · inspector
import {
  nwCompactSelection,
} from "./compact.js";
import {
  r17Hints, r17Names,
} from "../../landscape/roads/finishes.js";
import {
  r17Thumbnail,
} from "../../landscape/roads/swatches.js";

export function nwEditorCard(doc,aside,canvas,button,strip,selectionMask,roadWidth,selectionCard){
 const win=doc.defaultView,by=id=>doc.getElementById('nw-'+id);
 const make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
 const title=aside.querySelector('h2'),caption=make('span'),close=make('button','×');
 title.replaceChildren(caption,close);aside.prepend(title);
 caption.id='nw-card-title';close.type='button';close.id='nw-card-close';
 close.setAttribute('aria-label','Close pop-up');close.title='Close · Esc';
 aside.id='nw-editor-card';aside.setAttribute('role','dialog');aside.setAttribute('aria-labelledby',caption.id);
 button.setAttribute('aria-controls',aside.id);button.setAttribute('aria-haspopup','dialog');
 const facts=make('details');facts.className='ri-facts';
 facts.append(make('summary','Object properties'),by('selection-properties'));
 const actions=by('selection-actions');
 actions.after(facts);
 const filter=by('kind').closest('label'),picker=by('selection-picker');
 picker.querySelector('summary').after(filter);
 const details=by('details').closest('details');
 const transform=aside.querySelector('.ri-transform');
 const adjust=make('details');adjust.className='ri-adjust';
 adjust.append(make('summary','Transform & snapping'),by('tool-hint'),by('transform-extras'),by('tool-availability'));
 transform.prepend(adjust);
 const road=make('div');road.className='ri-width';
 const row=name=>{const node=make('div');node.className=name;return node;};
 const line=row('rline'),stepper=row('rstep'),scale=row('rscale'),tip=row('rtip'),foot=row('rfoot'),extra=row('rextra');
 const widthLabel=make('label','Width'),number=make('input'),range=make('input'),unit=make('span'),maxLabel=make('span');
 number.id=widthLabel.htmlFor='nw-width-metres';number.type='number';number.min='0.5';number.step='0.25';
 number.setAttribute('aria-label','Width in metres');
 range.type='range';range.min='0.5';range.step='0.25';range.setAttribute('aria-label','Road width in metres');
 const down=make('button','−'),up=make('button','+'),moreWidth=make('button'),note=make('span');
 down.setAttribute('aria-label','Narrow by half a metre');up.setAttribute('aria-label','Widen by half a metre');
 note.setAttribute('role','status');
 const focusRoad=make('button','Focus road'),retireRoad=make('button','Review deletion');
 unit.append(number,' m');stepper.append(down,unit,up);line.append(widthLabel,stepper);
 scale.append(make('span','0.5 m'),maxLabel);tip.textContent='In vertex mode, click + on the road to add a vertex.';
 foot.append(moreWidth,note);extra.append(focusRoad,retireRoad);
 road.append(line,range,scale,tip,foot,extra);actions.before(road);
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

 function expandRoad(open){
  extra.hidden=!open;moreWidth.setAttribute('aria-expanded',String(open));moreWidth.textContent=open?'Less  ⌃':'More  ⌄';
 }
 moreWidth.onclick=()=>expandRoad(extra.hidden);
 focusRoad.onclick=()=>by('focus-selection').click();
 retireRoad.onclick=()=>{by('road-retire').click();if(!by('apply').disabled)hide();};
 function widthNote(message=''){
  note.textContent=message||'Drag to resize · Undo anytime';note.dataset.error=String(!!message);
 }
 let pendingWidth=false;
 function syncWidth(){
  const pending=roadWidth.pending();
  const value=String(pending??by('road-edit-width').value);
  if(pending!==null){
   note.textContent='Review '+value+' m · Check the affected objects below.';note.dataset.error='false';
  }else if(pendingWidth)widthNote();
  pendingWidth=pending!==null;
  number.max=range.max=String(Math.max(24,Math.ceil(Number(value))));
  number.value=range.value=value;maxLabel.textContent=range.max+' m';
 }
 function previewWidth(){
  widthNote();range.value=number.value;
  roadWidth.preview(number.valueAsNumber);
 }
 function finishWidth(){
  const message=roadWidth.finish();
  syncWidth();if(!pendingWidth)widthNote(message);
 }
 function cancelWidth(){roadWidth.cancel();syncWidth();widthNote();}
 range.oninput=()=>{number.value=range.value;previewWidth();};
 number.oninput=previewWidth;
 range.onchange=number.onchange=finishWidth;
 range.onpointercancel=cancelWidth;
 number.onkeydown=range.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelWidth();}
  else if(e.key==='Enter'&&e.target===number){e.preventDefault();number.blur();}
 };
 function nudgeWidth(delta){
  number.value=Math.max(.5,Math.min(+range.max,+number.value+delta));previewWidth();finishWidth();
 }
 down.onclick=()=>nudgeWidth(-.5);up.onclick=()=>nudgeWidth(.5);
 const recovery=by('move-recovery');
 facts.append(details,recovery);

 const more=aside.querySelector('.ri-more');
 const reopen=make('button','Show selection');reopen.type='button';reopen.id='nw-show-selection';
 picker.before(reopen);reopen.onclick=()=>{if(count)show('object');};
 const compact=nwCompactSelection(doc,aside,selectionCard,dismiss);
 let compactTitle='';
 const selected=by('selected-kind').parentElement;
 const selectionNodes=[selected,by('selection-count'),by('selection-summary'),by('bridge-inspector'),
  by('stamp-instance'),road,actions,facts,transform];
 for(const node of selectionNodes)node.classList.add('ri-object');
 selected.classList.add('ri-kind');
 const style=make('style');
 style.textContent=`
 .ri #nw-editor-card>.ri-quick,.ri #nw-editor-card>.q-back{display:none}
 .ri main #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail){width:348px;background:#fffefa;padding:0 18px 16px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>h2{margin:0 -18px 17px;padding:14px 16px;font-size:18px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>:not(h2,.ri-quick){display:none!important}
 .ri #nw-editor-card.ri-simple.ri-detail[data-mode=object]>.q-back{display:block;margin-bottom:10px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>.ri-quick{display:grid;gap:14px;color:#203e39;font:14px system-ui}
 #nw-editor-card .ri-quick :is([hidden],.q-metrics:empty,.q-body:empty,.q-actions:empty){display:none!important}
 #nw-editor-card .ri-quick :is(.q-line,.q-foot,.q-actions,.q-field,.q-number){display:flex;align-items:center;justify-content:space-between;gap:7px;margin:0}
 #nw-editor-card .ri-quick :is(.q-field,.q-number){flex-direction:row;font-weight:650}
 #nw-editor-card #nw-smart-snap{appearance:auto;width:18px;height:18px;accent-color:#075b50;cursor:pointer}
 #nw-editor-card .ri-quick .q-actions{flex-wrap:wrap}
 #nw-editor-card .ri-quick .q-actions button{flex:1 1 42%}
 #nw-editor-card .ri-quick .q-body{display:grid;gap:10px}
 #nw-editor-card .ri-quick .q-roof strong{display:block;font-size:13px;margin-bottom:5px}
 #nw-editor-card .ri-quick .q-choices{display:flex;align-items:center;gap:4px}
 #nw-editor-card .ri-quick .q-choices button{flex:1;padding:7px 1px;min-width:0;font-size:12px}
 #nw-editor-card .ri-quick .q-choices:not(.q-colors) button[aria-pressed=true]{color:white;background:#116957;border-color:#116957}
 #nw-editor-card .ri-quick .q-colors{gap:8px;flex-wrap:wrap}
 #nw-editor-card .ri-quick .q-colors .q-swatch{border:0;border-radius:50%;flex:0 0 25px;height:25px;padding:0;color:white;font-size:15px}
 #nw-editor-card .ri-quick .q-swatch:is(:hover,[aria-pressed=true]){outline:2px solid #164f47;outline-offset:2px}
 #nw-editor-card .ri-quick .q-colors input{width:35px;min-width:0;height:29px;padding:2px;border:1px solid #adbbb4;border-radius:6px;cursor:pointer}
 #nw-editor-card .ri-quick .q-colors button:last-child{min-width:44px;background:transparent;border:none;color:#116957}
 #nw-editor-card .ri-quick .q-physical{width:100%;padding:12px 0;border-top:1px solid #d4dfd8}
 #nw-editor-card .ri-quick .q-physical small{color:#506f62;line-height:1.4}
 #nw-editor-card .ri-quick .q-field>span:first-child{font-size:15px}
 #nw-editor-card .ri-quick .q-metrics{display:grid;grid-template-columns:1fr 1fr;gap:12px}
 #nw-editor-card .ri-quick .q-metrics.q-census{grid-template-columns:1fr 1fr auto;gap:7px}
 #nw-editor-card .ri-quick .q-metrics>div{min-width:0;overflow-wrap:anywhere}
 #nw-editor-card .ri-quick .q-metrics small{display:block;color:#5b7069;margin-bottom:3px}
 #nw-editor-card .ri-quick .q-metrics strong{font-size:15px;font-weight:650}
 #nw-editor-card .ri-quick button{cursor:pointer;background:#f7f9f5;color:#26473e;border:1px solid #d4dfd8;padding:10px;border-radius:8px;font:600 13px system-ui}
 #nw-editor-card .ri-quick button:hover{background:#e0efe8}
 #nw-editor-card .ri-quick button:disabled{opacity:.52;cursor:default}
 #nw-editor-card .ri-quick button.q-main{background:#116957;color:white;border-color:transparent}
 #nw-editor-card .ri-quick button.q-main:hover{background:#084e42}
 #nw-editor-card .ri-quick .q-link{border-color:transparent;background:transparent;color:#116957}
 #nw-editor-card .ri-quick .q-danger{color:#994436}
 #nw-editor-card .ri-quick .q-line button{min-width:32px;height:32px;padding:0;font-size:18px}
 #nw-editor-card .ri-quick :is(input[type=text],select,.q-number){box-sizing:border-box;border:1px solid #cad7ce;background:white;border-radius:7px;padding:6px 8px;color:#274940;font:14px system-ui}
 #nw-editor-card .ri-quick :is(input[type=text],select){width:68%;min-width:0}
 #nw-editor-card .ri-quick input[type=range]{width:100%;cursor:pointer;accent-color:#126957;padding:0;margin:0}
 #nw-editor-card .ri-quick input[type=number]{appearance:textfield;padding:0;background:transparent;color:#183a32;font:650 15px system-ui;text-align:right;width:65px;min-width:0;border:none}
 #nw-editor-card .ri-quick.q-painting>:not(.q-palette){display:none!important}
 #nw-editor-card .ri-quick .q-samples{display:flex;align-items:center;gap:0;font-weight:500}
 #nw-editor-card .ri-quick .q-samples i{width:15px;height:15px;border-radius:50%;border:1px solid white;margin-left:-4px}
 #nw-editor-card .ri-quick .q-samples span{margin-left:7px}
 #nw-editor-card .ri-quick .q-influence{display:grid;gap:5px}
 #nw-editor-card .ri-quick .q-influence label{margin:0;font:600 13px system-ui}
 #nw-editor-card .ri-quick .q-influence small{margin-left:auto;color:#536c64;font-size:12px}
 #nw-editor-card .ri-quick .q-influence output{min-width:40px;text-align:right;font:650 13px system-ui;color:#116957}
 #nw-editor-card .ri-quick:has(.q-influence) button.q-palette-row{padding-block:8px}
 .ri #nw-editor-card.ri-simple[data-mode=object]:not(.ri-detail)>.ri-quick:has(.q-influence){gap:11px}
 #nw-editor-card .ri-quick .q-appearance .q-presets{margin-right:auto;padding:5px 9px;background:#e7f1eb}
 #nw-editor-card .ri-quick .q-presets-list{display:grid;max-height:253px;overflow:auto;gap:4px;overscroll-behavior:contain}
 #nw-editor-card .ri-quick .q-preset-line{display:flex;align-items:center;gap:5px;min-width:0}
 #nw-editor-card .ri-quick .q-preset-line input{flex:1;min-width:0;width:0}
 #nw-editor-card .ri-quick button.q-preset{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;text-align:left;align-items:center;gap:2px 8px;padding:7px 10px;background:#fff}
 #nw-editor-card .ri-quick button.q-preset:hover{background:#eff7f1;border-color:#80aa9c}
 #nw-editor-card .ri-quick button.q-preset[aria-pressed=true]{background:#e5f3eb;border-color:#116957;color:#116957}
 #nw-editor-card .ri-quick .q-preset small{grid-column:1/-1}
 #nw-editor-card .ri-quick .q-preset :is(strong,small){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #nw-editor-card .ri-quick .q-character-rows{border-block:1px solid #dfe7df}
 #nw-editor-card .ri-quick .q-appearance{padding-top:5px;border-top:1px solid #dfe7df;margin-bottom:-6px}
 #nw-editor-card .ri-quick .q-appearance strong{color:#527065;font-size:12px}
 #nw-editor-card .ri-quick .q-appearance button{padding:5px 0;font-size:12px}
 #nw-editor-card .ri-quick .q-appearance button:disabled{visibility:hidden}
 #nw-editor-card .ri-quick .q-character-rows svg{width:18px;height:18px;stroke:#19735e;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none}
 #nw-editor-card .ri-quick .q-character-rows .q-samples{margin-left:auto;font-size:13px;color:#126953;font-weight:600}
 #nw-editor-card .ri-quick .q-character-rows [data-inherited=true] .q-samples{color:#60746d;font-weight:500}
 #nw-editor-card .ri-quick .q-samples .q-chevron{font-size:19px;line-height:1;color:#618278}
 #nw-editor-card .ri-quick .q-character-head button{padding:2px 4px;font-size:13px}
 #nw-editor-card .ri-quick .q-character-head strong{font-size:15px}
 #nw-editor-card .ri-quick .q-modes{padding:3px;border-radius:10px;background:#eaf0eb}
 #nw-editor-card .ri-quick .q-modes button{border-color:transparent;background:transparent}
 #nw-editor-card .ri-quick .q-choices.q-modes button[aria-pressed=true]{color:#106752;background:white;border-color:#d9e4db;box-shadow:0 1px 3px #23392e19}
 #nw-editor-card .ri-quick .q-modes button:hover{background:#dbe9df}
 #nw-editor-card .ri-quick :is(.q-palette,.q-character-rows) :focus-visible{outline:2px solid #167561;outline-offset:-2px}
 #nw-editor-card .ri-quick button.q-palette-row{padding:11px 4px;height:auto;font-size:14px;width:100%;border:0;border-radius:0;background:white;justify-content:flex-start;gap:9px}
 #nw-editor-card .ri-quick button.q-palette-row:hover{background:#eef6f0}
 #nw-editor-card .ri-quick button.q-palette-row+button{border-top:1px solid #d4dfd8}
 #nw-editor-card .ri-quick .q-palette .q-weight.q-named{grid-template-columns:58px minmax(0,1fr) 38px;min-height:32px;font-size:13px;font-weight:600}
 #nw-editor-card .ri-quick .q-palette .q-foot label{font:600 14px system-ui;margin:0}
 #nw-editor-card .ri-quick .q-palette .q-foot output{font:650 14px system-ui;font-variant-numeric:tabular-nums;color:#116957}
 #nw-editor-card .ri-quick .q-palette small{font:12px/1.45 system-ui;color:#52685e}
 #nw-editor-card .ri-quick .q-palette .q-weight{display:grid;align-items:center;grid-template-columns:30px 60px minmax(0,1fr) 38px 24px;gap:6px}
 #nw-editor-card .ri-quick .q-ink{font:500 12px system-ui;white-space:nowrap}
 #nw-editor-card .ri-quick .q-weight button{padding:2px;font-size:17px}
 #nw-editor-card .ri-quick .q-weight output{text-align:right;font:600 13px system-ui;font-variant-numeric:tabular-nums}
 #nw-editor-card .ri-quick .q-weight input[type=color]{width:30px;min-width:0;height:30px;padding:1px;cursor:pointer;background:white;border:1px solid #ccd9d0;border-radius:6px}
 #nw-editor-card .ri-quick .q-palette .q-mix{max-height:190px;overflow:auto;gap:6px}
 #nw-editor-card .ri-quick .q-note{border-radius:8px;background:#edf5ee;color:#30564f;font:12px/1.45 system-ui;padding:10px 12px;overflow-wrap:anywhere}
 #nw-editor-card .ri-quick .q-note[data-error=true]{background:#fff1e2;color:#843d1e}
 .ri main,.ri.nw-show-all main{display:block}
 .ri.nw-show-all .map-wrap{display:block}
 .ri #nw-review-strip,.ri.nw-show-all #nw-review-strip{position:absolute;left:50%;right:auto!important;transform:translateX(-50%);bottom:12px;margin:0;width:max-content;max-width:min(570px,100% - 20px);max-height:45%;overflow:auto;box-sizing:border-box;overflow-wrap:anywhere;border:1px solid #b9cec4;box-shadow:0 4px 18px #19372b26;padding:8px 10px;border-radius:13px;background:var(--paper)}
 .ri #nw-review-strip[hidden],.ri #nw-review-strip #nw-apply:disabled,.ri #nw-review-strip:not([data-state=review]) #nw-review-details,.ri #nw-preview-label.ri-duplicate,.ri #nw-live-feedback:empty{display:none}
 .ri #nw-review-strip #nw-copy-error:not([hidden]){background:var(--jade);color:white}
 .ri .ri-copy-notice:not(:empty){color:var(--jade);font-size:12px;margin:5px 0}
 @media(max-width:420px){.ri #nw-review-strip[data-state=refused] #nw-review-state{flex-basis:100%}}
 .ri #nw-mountain-direction:not([hidden]){display:flex;padding:3px;gap:2px;background:#e9efe9;border-radius:10px}
 .ri #nw-mountain-direction button{border:0;padding:7px 12px;background:transparent;color:#23443b}
 .ri #nw-mountain-direction button:hover{background:#fff}
 .ri #nw-mountain-direction button[aria-pressed=true]{background:#126854;color:white}
 .ri #nw-mountain-direction #nw-mountain-lower[aria-pressed=true]{background:#365e65}
 .ri #nw-review-main{gap:6px;position:sticky;top:-8px;background:var(--paper);z-index:1}
 .ri #nw-review-state{font-size:13px;padding:0 7px 0 3px}
 .ri #nw-review-strip #nw-review-details{font-size:12px;color:#426256;margin-top:5px}
 .ri #nw-review-strip summary{cursor:pointer;font-weight:600;padding:3px}
 .ri #nw-review-strip #nw-effects{white-space:pre-wrap;overflow-wrap:anywhere}
 .ri #nw-review-strip #nw-preview-label,.ri #nw-live-feedback{color:#47605b;font-size:12px}
 .ri #nw-review-strip[data-state=refused]{border-color:#ca7966}
 .ri #nw-review-strip[data-state=refused] #nw-review-state{color:#9a3327}
 .ri #nw-review-strip #nw-blocked-banner{font-size:13px;line-height:1.5;padding:5px 2px}
 .ri #nw-blocked-banner button:disabled{display:none}
 .ri #nw-review-strip #nw-diagnostic{font-size:12px;border:0!important;padding:0!important;margin:0!important;max-height:none}
 .ri #nw-diagnostic-technical{color:#405752}

 .ri main #nw-editor-card{position:absolute;z-index:9;bottom:auto;right:auto;min-width:0;width:332px;max-width:calc(100% - 16px);height:auto;max-height:var(--card-height,70%);resize:none;padding:0 15px 14px;border:1px solid #193d3630;border-radius:14px;box-shadow:0 12px 36px #162e2933,0 2px 6px #162e2915;overflow-y:auto;overflow-x:hidden}
 .ri #nw-editor-card>h2{position:sticky;top:0;z-index:4;display:flex;align-items:center;justify-content:space-between;background:#163938;color:#fffaf0;margin:0 -15px 12px;padding:10px 12px 10px 16px;cursor:grab;touch-action:none;user-select:none;border:0;font-size:16px}
 .ri #nw-editor-card>h2:active{cursor:grabbing}
 .ri #nw-card-title{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .ri #nw-card-title:before{content:'⠿';color:#dfc389;margin-right:9px}
 .ri #nw-card-close{font-size:21px;line-height:24px;padding:0 6px;color:white;background:#ffffff17;border:none}
 .ri #nw-card-close:hover{background:#ffffff35}
 .ri #nw-editor-card .ri-kind,.ri #nw-editor-card #nw-selection-count{display:none}
 .ri #nw-editor-card:not([data-mode=object])>.ri-object,
 .ri #nw-editor-card:not([data-mode=tools])>:is(.ri-more,#nw-selection-picker,#nw-advanced,#nw-show-selection),
 .ri #nw-editor-card:not([data-mode=water])>#nw-water-tools,
 .ri #nw-editor-card:not([data-mode=bridge])>#nw-bridge-tools,
 .ri #nw-editor-card:not([data-mode=panel])>.nw-road-panel{display:none}
 .ri #nw-editor-card :is(.ri-facts,.ri-transform,#nw-selection-picker){border-top:1px solid var(--line);margin-top:8px}
 .ri #nw-editor-card #nw-stamp-instance:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:9px}
 .ri #nw-editor-card #nw-stamp-instance label{margin:0;gap:4px;font-size:12px}
 .ri #nw-editor-card #nw-stamp-link{font-size:12px;color:#526e64;margin:4px 0}
 .ri #nw-editor-card #nw-stamp-link:has(+button[hidden]){grid-column:1/-1}
 .ri main #nw-editor-card[data-mode=object]:has(.ri-width:not([hidden])){width:348px;background:#fffefa;padding:0 18px 16px}
 .ri #nw-editor-card[data-mode=object]:has(.ri-width:not([hidden]))>h2{margin:0 -18px 17px;padding:14px 16px;font-size:18px}
 .ri #nw-editor-card[data-mode=object]:has(.ri-width:not([hidden]))>:not(h2,.ri-width){display:none!important}
 .ri #nw-editor-card[data-mode=object] .ri-width:not([hidden]){display:block;font:14px system-ui;color:#203e39}
 .ri #nw-editor-card .ri-width :is(.rline,.rfoot,.rscale,.rstep,.rextra,.rtip){display:flex;align-items:center;justify-content:space-between;gap:8px}
 .ri #nw-editor-card .ri-width .rline label{font-size:15px;font-weight:650}
 .ri #nw-editor-card .ri-width button:enabled{cursor:pointer;border:1px solid #d4dfd8;background:#f7f9f5;color:#26473e;border-radius:8px;padding:10px 12px;font:600 13px system-ui}
 .ri #nw-editor-card .ri-width button:enabled:hover{background:#e0efe8}
 .ri #nw-editor-card .ri-width .rstep button{padding:0;width:32px;height:32px;font-size:19px}
 .ri #nw-editor-card .ri-width .rstep span{display:flex;align-items:center;gap:3px;border:1px solid #cad7ce;background:white;border-radius:7px;padding:4px 8px;color:#597069}
 .ri #nw-editor-card .ri-width input[type=number]{appearance:textfield;-moz-appearance:textfield;min-width:0;width:43px;text-align:right;font:650 15px system-ui;border:0;padding:0;color:#183a32}
 .ri #nw-editor-card .ri-width input::-webkit-inner-spin-button{display:none!important}
 .ri #nw-editor-card .ri-width input[type=range]{margin:13px 0 0;cursor:pointer}
 .ri #nw-editor-card .ri-width .r17{margin-top:11px;border-top:1px solid #e5e9e3;padding-top:11px}
 .ri #nw-editor-card .r17 .rline span,.ri #nw-editor-card .r17 output{font:600 12px system-ui;color:#346255}
 .ri #nw-editor-card .r17-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0 13px}
 .ri #nw-editor-card .ri-width .r17-grid button{display:block;min-width:0;min-height:0;font:600 11px/16px system-ui;padding:3px;background:white;color:#29463e;border:1px solid #d2ded5;border-radius:7px}
 .ri #nw-editor-card .ri-width .r17-grid button[aria-pressed=true]{background:#e4f2e9;color:#075847;box-shadow:inset 0 0 0 1px #126956;border-color:#126956}
 .ri #nw-editor-card .r17-grid canvas{display:block;width:100%;height:25px;position:static;pointer-events:none;border-radius:4px;margin:0 0 2px}
 .ri #nw-editor-card .ri-width .r17 input[type=range]{margin:5px 0 0}
 .ri #nw-editor-card .ri-width .rscale{font-size:11px;color:#5b7069}
 .ri #nw-editor-card .ri-width .rtip{justify-content:flex-start;margin:15px 0 18px;background:#edf5ee;border-radius:8px;font-size:12px;padding:11px 9px;color:#30564f}
 .ri #nw-editor-card .ri-width .rtip b{background:#126956;color:white;border-radius:50%;width:19px;text-align:center;font:600 16px/19px system-ui}
 .ri #nw-editor-card .ri-width .rextra[hidden]{display:none}
 .ri #nw-editor-card .ri-width .rextra:not([hidden]){margin-top:10px}
 .ri #nw-editor-card .ri-width .rextra button{flex:auto}
 .ri #nw-editor-card .ri-width .rextra button:last-child{color:#994436}
 .ri #nw-editor-card .ri-width .rfoot span{font:12px system-ui;color:#506f62}
 .ri #nw-editor-card .ri-width .rfoot span[data-error=true]{color:#9c4025}
 .ri #nw-editor-card .ri-width label{margin:0;font-size:12px;gap:4px}
 .ri #nw-editor-card .ri-width input[type=range],.ri #nw-editor-card #nw-advanced-height-range{width:100%;accent-color:#176a5c;padding:0;grid-column:1/-1}
 .ri #nw-editor-card #nw-primary-commands{margin-top:6px;gap:6px}
 .ri #nw-editor-card #nw-primary-commands button{flex:auto}
 .ri #nw-editor-card .nw-road-panel{min-width:0;max-width:100%;box-sizing:border-box}
 .ri #nw-editor-card .ri-transform{padding-top:0;margin-top:0}
 .ri #nw-editor-card .ri-transform details.ri-precise{margin:0}
 .ri #nw-editor-card .ri-transform .ri-precise>summary{padding:9px 2px}
 .ri #nw-editor-card :is(#nw-building-height-review,#nw-building-label-review):enabled{color:white;background:#126b5c}
 .ri #nw-editor-card :is(#nw-building-height-review,#nw-building-label-review):enabled:hover{background:#105447}
 .ri.nw-show-all #nw-editor-card[data-mode=tools]>.ri-transform{display:block}
 .ri #nw-editor-card #nw-move-recovery{min-width:0}
 .ri #nw-editor-card #nw-selected-id{overflow-wrap:anywhere}
 .ri #nw-editor-card #nw-selection-properties{overflow-wrap:anywhere}
 .ri #nw-editor-card[data-mode=object] .ri-width[hidden]{display:none}
 .ri #nw-editor-card #nw-selection-actions{margin-bottom:4px}
 .ri #nw-editor-card .ri-precise{margin:6px 0}
 .ri #nw-editor-card #nw-selection-properties{margin-top:4px}
 .ri #nw-editor-card[data-mode=tools] .ri-more{margin:5px 0}
 `;
 doc.head.append(style);
 let anchor=null,manual=null,drag=null,kind='',count=0,tool='select',last='',mode='';
 const label=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
 // A summed-area table makes each trial rectangle a constant-time lookup,
 // including for concave outlines, holes and disconnected selections.
 let maskLayer=null,maskSum=null,lastPlacement=null;
 function automatic(box,floor,width,height,reserved){
  const step=Math.max(5,Math.ceil(Math.max(box.width,floor)/400));
  const cols=Math.ceil(box.width/step),rows=Math.ceil(floor/step);
  if(!maskLayer||maskLayer.width!==cols||maskLayer.height!==rows){
   maskLayer=doc.createElement('canvas');maskLayer.width=cols;maskLayer.height=rows;
   maskSum=new Uint32Array((cols+1)*(rows+1));
  }
  const mask=maskLayer.getContext('2d',{willReadFrequently:true});
  mask.clearRect(0,0,cols,rows);mask.save();
  try{mask.scale(1/step,1/step);selectionMask(mask);}finally{mask.restore();}
  const pixels=mask.getImageData(0,0,cols,rows).data,stride=cols+1;
  // The zero border is never overwritten. Every interior cell is rebuilt.
  const sum=maskSum;
  for(let j=1;j<=rows;j++){
   let line=0;
   for(let i=1;i<=cols;i++){
    line+=pixels[4*((j-1)*cols+i)-1];
    sum[j*stride+i]=sum[(j-1)*stride+i]+line;
   }
  }
  const w=Math.ceil(width/step),h=Math.ceil(height/step),margin=Math.ceil(8/step);
  const left=Math.min(margin,Math.max(0,Math.floor((cols-w)/2)));
  const top=Math.min(margin,Math.max(0,Math.floor((rows-h)/2)));
  let best={x:8,y:8},score=Infinity;
  const norm=box.width**2+box.height**2;
  for(let j=top;j<=rows-h-top;j++){
   const y=j*step,dy=Math.max(y-anchor.y,anchor.y-y-height,0);
   const header=0.2*(y+48-anchor.y)**2;
   if((dy*dy+header)/norm>=score)continue;
   for(let i=left;i<=cols-w-left;i++){
    const start=j*stride+i,end=start+h*stride;
    const overlap=sum[end+w]-sum[end]-sum[start+w]+sum[start];
    if(overlap>=score)continue;
    const x=i*step,dx=Math.max(x-anchor.x,anchor.x-x-width,0);
    // Protect the click even on a full-screen selection. Prefer a nearby header on ties.
    const penalty=(dx<36&&dy<36?1e9:0)+overlap;
    if(penalty>=score)continue;
    const distance=(dx*dx+dy*dy+0.05*(x+width/2-anchor.x)**2+header)/norm;
    // A reserved control can only increase the score. Keep the first equal fit.
    if(penalty+distance>=score)continue;
    let blocked=false;
    for(const r of reserved)if(x<r.right&&x+width>r.x&&y<r.bottom&&y+height>r.y){blocked=true;break;}
    const cost=(blocked?1e8:0)+penalty+distance;
    if(cost<score){best={x,y};score=cost;}
   }
  }
  return best;
 }
 function place(resetScroll=false){
  if(!mode)return;
  const box=canvas.getBoundingClientRect(),floor=strip.hidden?box.height:Math.min(box.height,strip.getBoundingClientRect().top-box.top);
  const bar=doc.querySelector('.ri-camera')?.getBoundingClientRect();
  const top=bar?bar.bottom-box.top+8:8;
  const limit=Math.max(90,Math.min(540,floor-top-10));
  if(aside.style.getPropertyValue('--card-height')!==limit+'px')aside.style.setProperty('--card-height',limit+'px');
  const width=aside.offsetWidth,height=aside.offsetHeight;
  if(resetScroll)aside.scrollTop=0;
  const overview=by('overview'),overviewRect=!manual&&overview&&!overview.hidden?overview.getBoundingClientRect():null;
  let x=box.width-width-14,y=14;
  if(manual)({x,y}=manual);
  else if(anchor&&floor>0&&box.width>0){
   const key=[...selectionCard.placementPose(),box.width,box.height,floor,width,height,anchor.x,anchor.y];
   const reserved=[];
   for(const r of [by('add')?.getBoundingClientRect(),bar,overviewRect])if(r){
    const x=r.left-box.left-6,y=r.top-box.top-6,right=r.right-box.left+6,bottom=r.bottom-box.top+6;
    key.push(x,y,right,bottom);reserved.push({x,y,right,bottom});
   }
   if(!lastPlacement||lastPlacement.key.length!==key.length||!key.every((v,i)=>v===lastPlacement.key[i]))
    lastPlacement={key,point:automatic(box,floor,width,height,reserved)};
   ({x,y}=lastPlacement.point);
  }
  else if(mode!=='tools'){x=14;y=62;}
  if(overviewRect){
   const r=overviewRect;
   if(x+width>r.left-box.left-6&&y<r.bottom-box.top+6){
    if(r.left-box.left>width+20)x=r.left-box.left-width-10;
    else if(r.bottom-box.top+height+16<floor)y=r.bottom-box.top+8;
   }
  }
  const px=(v,max)=>Math.max(8,Math.min(Math.round(v),max))+'px';
  if(!manual&&bar&&x<bar.right-box.left+6)y=Math.max(top,y);
  const left=px(x,box.width-width-8),upper=px(y,floor-height-8);
  if(aside.style.left!==left)aside.style.left=left;
  if(aside.style.top!==upper)aside.style.top=upper;
 }
 function hide(){
  selectionCard.cancel();roadWidth.cancel();mode='';anchor=manual=drag=lastPlacement=null;
  doc.body.classList.add('nw-inspector-hidden');button.setAttribute('aria-expanded','false');
 }
 function show(next,point=null){
  mode=next;anchor=point;manual=null;
  aside.dataset.mode=mode;doc.body.classList.remove('nw-inspector-hidden');
  button.setAttribute('aria-expanded',String(mode==='tools'));
  compact.reset();
  caption.textContent=mode==='object'?(compactTitle||label(kind||'Selection')):
   mode==='panel'?by('tool-'+tool).textContent:mode==='tools'?'Map tools':label(mode);
  expandRoad(false);widthNote();place(true);
 }
 function endSurvey(){
  const field=by('survey-mode');
  if(tool==='measure'&&field.value!=='off'){
   field.value='off';field.dispatchEvent(new win.Event('change'));
  }
 }
 function dismiss(){
  if(!mode)return false;
  if(by('advanced').open)by('all-controls').click();
  if(mode==='panel')endSurvey();
  hide();canvas.focus({preventScroll:true});return true;
 }
 close.onclick=dismiss;
 button.onclick=()=>{
  if(mode==='tools'){dismiss();return;}
  endSurvey();more.open=true;show('tools');
 };
 title.addEventListener('pointerdown',e=>{
  if(e.button!==0||close.contains(e.target))return;
  e.preventDefault();title.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX-aside.offsetLeft,y:e.clientY-aside.offsetTop};
 });
 title.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  manual={x:e.clientX-drag.x,y:e.clientY-drag.y};place();
 });
 title.addEventListener('lostpointercapture',()=>{drag=null;});
 for(const name of ['water','bridge']){
  by(name+'-toggle').addEventListener('click',()=>{endSurvey();show(name);});
 }
 by('tool-select').addEventListener('click',()=>{if(tool==='select')hide();});
 by('draw-road').addEventListener('click',hide);
 by('fit').addEventListener('click',()=>{if(mode==='object')hide();});
 by('entity').addEventListener('change',()=>{if(count&&tool==='select'&&mode==='tools'&&!by('advanced').open)show('object');});
 if(win.ResizeObserver){
  // Changing the card height in the observer itself can trigger another
  // resize delivery in the same frame, especially on compact windows.
  let frame=null;
  const observer=new win.ResizeObserver(()=>{
   if(frame===null)frame=win.requestAnimationFrame(()=>{frame=null;place();});
  });
  for(const el of [canvas,aside,strip])observer.observe(el);
 }
 hide();
 return {
  place,preparingPick:selectionCard.preparingPick,
  dismiss:()=>mode==='object'&&compact.back()?true:dismiss(),
  clearObject(){if(mode==='object')hide();},
  tool(id){
   if(id!=='measure')endSurvey();
   tool=id;if(id==='select'||id==='measure')hide();else show('panel');
  },
  pick(point){
   if(!count){if(mode!=='panel')dismiss();return;}
   if(tool==='select'){
    if(by('advanced').open)by('all-controls').click();
    if(!road.hidden)syncWidth();show('object',point);
   }
  },
  update(info,roots,current,review){
   kind=info?.kind||'';count=roots.length;reopen.hidden=!count;
   compactTitle=compact.render(info,roots,review);
   if(mode==='object'&&compactTitle&&caption.textContent!==compactTitle)caption.textContent=compactTitle;
   road.hidden=kind!=='road'||count!==1;
   if(!road.hidden){
    refreshFinish(roots[0].id,review);
    const label=roadWidth.scope();if(tip.textContent!==label)tip.textContent=label;
    if(!roadWidth.active()&&(pendingWidth!==(roadWidth.pending()!==null)||number.value!==String(roadWidth.pending()??by('road-edit-width').value)))syncWidth();
    range.disabled=number.disabled=down.disabled=up.disabled=!!review||by('road-width-preview').disabled;
    retireRoad.disabled=!!review||by('road-retire').disabled;
   }
   const key=count===1?roots[0].id:String(count);
   if(tool!==current){tool=current;if(mode==='panel')hide();}
   if(key!==last){
    last=key;facts.open=false;adjust.open=false;
    if(kind==='road')syncWidth();
    if(!count&&mode==='object')hide();
    else if(count&&tool==='select'&&mode==='object'&&!selectionCard.preparingPick())show('object',anchor);
   }
  }
 };
}
