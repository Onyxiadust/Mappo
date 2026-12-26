// layout · preview-workbench.js


export function nwArrangeEditor(doc){
 const get=id=>doc.getElementById('nw-'+id),make=(tag,cls,text)=>{
  const el=doc.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;
 };
 const bar=doc.querySelector('header .nw-document'),rail=doc.querySelector('header .nw-tools');
 const aside=doc.querySelector('main aside'),map=get('map').parentElement;
 const heading=bar.querySelector('h1'),open=get('open').closest('label');
 const style=make('style','ri-style');
 style.textContent=`
 body.ri{--ink:#142e30;--jade:#126b5c;--line:#d8e1dc;--paper:#fcfcf8;grid-template-columns:minmax(0,1fr);color:var(--ink)}
 .ri>header{display:contents}
 .ri>main{grid-column:1;grid-row:2;min-width:0;position:relative}
 .ri>footer{grid-row:3;grid-column:1/-1;position:relative;display:flex;align-items:center;flex-wrap:nowrap;gap:12px;height:28px;box-sizing:border-box;padding:0 16px;background:#f7f9f5;border-top:1px solid var(--line);min-width:0;color:#34534d;font-size:12px}
 .ri footer #nw-feedback{min-width:0;flex:1;padding-left:18px;position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .ri #nw-feedback:before{content:'✓';position:absolute;left:0;top:50%;transform:translateY(-50%);font:bold 12px/14px system-ui;color:#126b5c}
 .ri footer [data-level=warning]{color:#82500a;font-weight:600}
 .ri footer [data-level=error]{color:#a6372a;font-weight:600}
 .ri #nw-feedback[data-level=warning]:before{content:'!';color:#704200;background:#ffdf98;text-align:center;width:14px;border-radius:50%}
 .ri #nw-feedback[data-level=error]:before{content:'×';background:#ac392b;color:white;text-align:center;width:14px;border-radius:50%}
 .ri #nw-map-info{display:flex;align-items:center;gap:12px;border:0;background:none;padding:0;color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
 .ri #nw-map-info:before{content:'';position:absolute;inset:0}
 .ri #nw-map-info:after{content:'';width:6px;height:6px;border:solid var(--jade);border-width:1.5px 1.5px 0 0;transform:translateY(2px) rotate(-45deg)}
 .ri #nw-map-info[aria-expanded=true]:after{transform:translateY(-2px) rotate(135deg)}
 .ri>footer:has(#nw-map-info:is(:hover,[aria-expanded=true])){background:#e9f2ea}
 .ri #nw-map-info:focus-visible{outline:2px solid var(--jade);outline-offset:2px}
 .ri .ri-info-label{display:none;font-weight:600}
 .ri #nw-map-info-panel{inset:auto 8px 35px auto;max-height:calc(100dvh - 50px);overflow-wrap:anywhere}
 .ri #nw-map-info-panel>*:not([hidden]){display:block}
 .ri #nw-map-info-panel strong{font-size:15px;margin-bottom:4px}
 .ri #nw-map-info-panel #nw-history{font-size:12px;color:#536b63}
 .ri .ri-full-status{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line);white-space:pre-wrap;user-select:text}
 @media(max-width:680px){
  .ri>footer{padding:0 10px;height:34px;gap:8px}
  .ri .ri-info-label{display:block}
  .ri .ri-map-totals{display:none}
  .ri #nw-map-info-panel{bottom:40px}
 }
 .ri .nw-document{grid-column:1/-1;grid-row:1;display:flex;gap:5px;background:#132f31;color:#f4f6ed;padding:10px 15px;box-sizing:border-box;box-shadow:0 2px 8px #142b2720}
 .ri .nw-document h1{display:flex;align-items:center;gap:10px;font-size:18px;letter-spacing:-.6px;margin:0 auto 0 0;white-space:nowrap}
 .ri .nw-document h1 svg{width:31px;height:31px;color:#dfbb77}
 .ri :where(header,aside,#nw-review-strip) button,.ri .nw-tool-popup>summary{border-radius:7px;border:1px solid var(--line);background:#f1f5ef;color:#203c37;font-size:12px;font-weight:550;padding:7px 10px;cursor:pointer;transition:background-color .12s,color .12s}
 .ri :where(header,aside,#nw-review-strip) button:disabled{cursor:default;opacity:.48}
 .ri :where(header,aside,#nw-review-strip) button:enabled:hover,.ri .nw-tool-popup>summary:hover{background:#dcebe3;color:#124b40}
 .ri :where(header,aside,#nw-review-strip) :focus-visible{outline:2px solid #c6953b;outline-offset:2px}
 .ri .nw-document>button{display:inline-flex;align-items:center;gap:7px;min-height:34px;border-color:transparent;background:transparent;color:#f1f5ef;box-sizing:border-box}
 .ri .nw-document>button:enabled:hover,.ri #nw-inspector-toggle[aria-expanded=true]{background:#325451;color:white}
 .ri .nw-document #nw-generation-studio{background:#eed29b;color:#24352e;margin-left:8px;border:0;padding:9px 15px}
 .ri header svg{width:17px;height:17px;flex:none;pointer-events:none}
 .ri .nw-tools{display:none}
 .ri #nw-apply:enabled{background:var(--jade);color:white}
 .ri #nw-generation>div,.ri.nw-show-all #nw-generation>div{position:static;display:grid;gap:4px;padding:4px;width:auto;border:0;box-shadow:none}
 .ri #nw-generation label{padding:0;margin:0;min-width:0}
 .ri #nw-generation>div>*{min-width:0}
 .ri .ri-camera{position:absolute;top:14px;left:16px;z-index:5;display:flex;align-items:center;gap:3px;padding:4px 6px;background:var(--paper);border:1px solid #25423824;box-shadow:0 3px 13px #22332e18;border-radius:10px}
 .ri .ri-camera button{background:none;border:none;cursor:pointer;padding:5px 9px;font-weight:600;border-radius:6px;color:var(--ink)}
 .ri .ri-camera button:hover{background:#e2ede6}
 .ri #nw-zoom{font-size:11px;font-variant-numeric:tabular-nums;min-width:64px;text-align:center}
 .ri #nw-fit{border-right:1px solid var(--line);border-radius:4px;font-size:12px}
 .ri #nw-hover{display:none}
 .ri #nw-map-quality{top:92px}
 .ri main aside{border:1px solid #183f3526;background:var(--paper);border-radius:14px;box-shadow:0 6px 26px #152e2821;padding:16px;scrollbar-width:thin;overscroll-behavior:contain}
 .ri aside h2{font-size:17px;letter-spacing:-.4px;margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--line)}
 .ri aside :is(input:not([type=checkbox],[type=radio]),select){border:1px solid #cbd8d2;border-radius:6px;padding:6px;box-sizing:border-box;max-width:100%;min-width:0}
 .ri aside summary{font-size:12px;padding:9px 2px}
 .ri aside details[open]>summary{color:var(--jade)}
 .ri aside .nw-options{display:grid;gap:7px;margin:10px 0;padding:12px;background:#edf3ef;border-radius:9px}
 .ri aside .nw-options label{display:flex;align-items:center;justify-content:space-between;gap:6px}
 .ri aside .nw-options label:has(input[type=checkbox]){justify-content:flex-start}
 .ri aside .nw-options select{max-width:54%}
 .ri .nw-tool-popup>div{position:static;box-sizing:border-box;width:100%;max-height:none;padding:8px;box-shadow:none}
 .ri .nw-transform-extras{display:flex;flex-wrap:wrap;margin:10px 0}
 .ri .nw-tool-popup[open]{flex-basis:100%}
 .ri #nw-tool-hint,.ri #nw-tool-availability{display:block;line-height:1.5;font-size:11px;color:#516961;margin:7px 0}
 .ri #nw-review-strip{border-radius:11px;box-shadow:0 3px 14px #28392c14;background:#fcfdf9f7;padding:9px 12px}
 .ri .ri-transform details.ri-precise{border-top:1px solid var(--line);margin:10px 0}
 .ri aside .ri-precise>summary{padding:12px 0}
 .ri .ri-transform .nw-options[hidden]{display:none!important}
 .ri .ri-transform .nw-options:before{font-size:12px;font-weight:700}
 .ri #nw-move-options:before{content:'Move'}
 .ri #nw-rotate-options:before{content:'Rotate'}
 .ri #nw-scale-options:before{content:'Scale'}
 .ri .nw-document #nw-generation-studio:hover{background:#ffe2ad}
 .ri .ri-camera button:focus-visible{outline:2px solid var(--jade)}
 .ri .nw-document>button{font-size:13px}
 .ri #nw-map-quality{max-width:38%}
 .ri .ri-precise>summary{cursor:pointer}
 .ri.nw-show-all .ri-precise{display:block}
 .ri .ri-camera #nw-zoom-out,.ri .ri-camera #nw-zoom-in{font-size:16px}
 .ri .nw-document #nw-generation-studio{white-space:nowrap}
 .ri :is(#nw-tool-hint,#nw-tool-availability):empty{display:none}
 .ri .nw-document>button:disabled{opacity:.45;color:white;background:none}
 .ri .nw-document>button[hidden]{display:none}
 .ri .ri-transform:has(#nw-move-options[hidden]) .ri-precise{display:none}
 .ri .ri-more>section{display:flex;gap:5px;flex-wrap:wrap;margin:0 0 12px}
 .ri .ri-more h3{width:100%;margin:5px 0;font-size:12px;color:#516961}
 .ri .ri-more button[aria-pressed=true]{background:var(--jade);color:white}
 .ri .ri-more #nw-generation{width:100%}
 .ri .ri-more #nw-generation>div{grid-template-columns:minmax(0,1fr)}
 .ri .ri-more #nw-generation:not([open])>div{display:none}
 .ri >header #nw-recovery-warning:not([hidden]){position:fixed;z-index:65;top:60px;left:20%;max-width:60%;background:#fff6d4;padding:12px}
 .ri #nw-review-state:before{content:'';display:inline-block;background:#2c9070;width:7px;height:7px;border-radius:50%;margin-right:8px}
 .ri #nw-review-strip[data-state=refused] #nw-review-state:before{background:#bc5137}
 .ri #nw-review-strip:is([data-state=live],[data-state=review]) #nw-review-state:before{background:#c69132}
 .ri .nw-document{flex-wrap:nowrap;height:55px;gap:4px}
 .ri .nw-document h1{margin:0 9px 0 0;padding-right:16px;border-right:1px solid #ffffff30}
 .ri .nw-document>button{white-space:nowrap;justify-content:center;min-width:34px}
 .ri .nw-document>button[aria-expanded=true]{background:#325451}
 .ri .nw-document :is(#nw-save,#nw-undo,#nw-redo,#nw-settings){font-size:0;gap:0;padding:7px}
 .ri #nw-file:after{content:'';width:5px;height:5px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
 .ri .ri-map-name{flex:1;min-width:0;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;text-align:center;font-size:13px;color:#cee1d9}
 .ri .ri-dropdown{position:fixed;inset:60px 10px auto auto;margin:0;box-sizing:border-box;width:min(340px,100vw - 20px);max-height:calc(100dvh - 76px);overflow:auto;background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 32px #11292436;padding:16px;font:13px/1.5 system-ui}
 .ri #nw-file-panel{right:auto;width:186px;padding:6px}
 .ri #nw-file-panel button{display:flex;align-items:center;gap:11px;width:100%;padding:10px;background:transparent;border:0;text-align:left}
 .ri #nw-file-panel button:enabled:hover{background:#e1eee6}
 .ri #nw-file-panel svg{color:var(--jade)}
 .ri #nw-settings-panel label{display:flex;align-items:center;gap:8px;margin:10px 0}
 .ri #nw-settings-panel input{accent-color:var(--jade)}
 .ri #nw-preferences{border-top:1px solid var(--line);padding-top:10px}
 .ri #nw-preferences summary{cursor:pointer;font-weight:600}
 .ri #nw-preferences label{justify-content:space-between}
 .ri #nw-preferences input{width:82px;min-width:0;padding:5px;border:1px solid #baccc3;border-radius:5px}
 .ri #nw-pref-save{background:var(--jade);color:white}
 @media(max-width:940px){
  .ri .nw-document{padding:7px;gap:3px;height:49px}
  .ri .nw-document h1{font-size:15px}
  .ri .nw-document :is(#nw-png-open,#nw-inspector-toggle){font-size:0;gap:0;padding:7px}
  .ri .ri-dropdown{top:54px}
 }
 @media(max-width:700px){
  .ri .nw-document h1{font-size:0;gap:0;padding-right:6px;margin:0}
  .ri .nw-document #nw-generation-studio{font-size:11px;padding:7px;margin:0}
  .ri .ri-camera{left:6px;top:6px}.ri main aside{max-width:calc(100% - 12px);min-width:0;right:6px}
 }
 @media(max-width:540px){
  .ri .nw-document :is(#nw-save,#nw-png-open){display:none}
  .ri .ri-map-name{visibility:hidden;width:0}
 }
 @media(max-width:420px){
  .ri .nw-document #nw-generation-studio{font-size:0;gap:0}
  .ri .nw-document{gap:2px;padding-inline:4px}
 }
 `;
 doc.head.append(style);
 const paths={
  settings:'M10 2h4l.6 2.6 2 .9 2.4-1.3 2.8 3-1.4 2.2.8 2.1 2.3.6-.4 3.6-2.6.3-1.2 2 1 2.2-3.4 2-1.8-1.9-2.2.3-1.1 2.2-3.6-1 .1-2.5-1.9-1.3-2.3.8-1.8-3.4 2-1.7-.2-2.3-2.4-1 .9-3.6 2.6.1L7 5.5 9.4 4.6zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
  open:'M3 18V5h7l2 3h9v3M2 20l4-9h16l-4 9z',
  'png-open':'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6M21 11H10q-7 0-7 8',
  'inspector-toggle':'M3 6h18M3 17h18M8 3v6m8 5v6',
  'generation-studio':'M2 19l7-13 4 7 3-4 6 10zM6 12l3 2 3-2',
  add:'M12 4v16M4 12h16',
 };
 function icon(node,key){
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  for(const [k,v] of Object.entries({fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round',d:paths[key]}))path.setAttribute(k,v);
  svg.append(path);node.prepend(svg);
 }
 // Keep the existing command targets mounted for shortcuts and Add actions.
 rail.hidden=true;
 heading.title=heading.textContent;heading.textContent='MappoStudio';icon(heading,'generation-studio');
 const navButton=(key,name)=>{
  const el=make('button','',name);el.type='button';el.id='nw-'+key;el.title=name;el.setAttribute('aria-label',name);
  return el;
 };
 function disclosure(key,name,parent=bar){
  const trigger=navButton(key,name),panel=make('section','ri-dropdown');
  panel.id=trigger.id+'-panel';panel.popover='auto';panel.setAttribute('aria-label',name);
  trigger.popoverTargetElement=panel;trigger.setAttribute('aria-controls',panel.id);
  trigger.setAttribute('aria-expanded','false');
  panel.addEventListener('beforetoggle',event=>{
   const shown=event.newState==='open';
   trigger.setAttribute('aria-expanded',String(shown));
   if(shown&&key==='file')panel.style.left=Math.max(6,trigger.getBoundingClientRect().left)+'px';
  });
  // Keep the editor's map shortcuts out of the open disclosure.
  panel.addEventListener('keydown',event=>event.stopPropagation());
  trigger.addEventListener('keydown',event=>{
   if(panel.matches(':popover-open'))event.stopPropagation();
  });
  doc.addEventListener('focusin',event=>{
   if(panel.matches(':popover-open')&&event.target!==trigger&&!panel.contains(event.target))panel.hidePopover();
  });
  parent.append(trigger,panel);
  return panel;
 }
 bar.prepend(heading);
 const files=disclosure('file','File');
 rail.append(open);
 for(const [key,name] of [['open','Open map…'],['save','Save map'],['png-open','Export PNG…']]){
  const target=get(key),item=navButton('file-'+key,name);
  icon(item,key);files.append(item);
  const sync=()=>{item.disabled=target.disabled;};
  new doc.defaultView.MutationObserver(sync).observe(target,{attributes:true,attributeFilter:['disabled']});sync();
  item.addEventListener('click',()=>{files.hidePopover();get('file').focus();target.click();});
 }
 const mapName=make('span','ri-map-name');mapName.id='nw-map-name';
 for(const [key,name] of [['save','Save map'],['undo','Undo'],['redo','Redo'],['png-open','Export'],['generation-studio','Generation Studio'],['inspector-toggle','Tools']]){
  const el=get(key);
  if(key==='png-open')bar.append(mapName);
  if(key==='generation-studio')el.removeAttribute('style');
  el.textContent=name;el.title=key==='png-open'?'Export PNG':name;el.setAttribute('aria-label',el.title);
  icon(el,key);bar.append(el);
 }
 const settings=disclosure('settings','Settings');
 icon(get('settings'),'settings');
 const prefs=get('preferences');
 prefs.querySelector('summary').textContent='Keyboard shortcuts';
 settings.append(make('strong','','Editor settings'),get('auto-commit-gesture').closest('label'));
 const actions=get('review-strip'),diagnostic=get('diagnostic'),technical=get('diagnostic-technical');
 actions.hidden=true;
 const copy=make('button','','Copy error report'),notice=make('div','ri-copy-notice');
 copy.id='nw-copy-error';copy.type='button';copy.hidden=true;
 notice.setAttribute('role','status');
 get('cancel').before(copy);get('review-main').after(notice);
 const field=get('failed-request');
 let attempt=0;
 function resetCopy(){
  attempt++;notice.textContent='';
 }
 new doc.defaultView.MutationObserver(resetCopy).observe(get('blocked-banner'),{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true,characterData:true});
 copy.addEventListener('click',async()=>{
  const text=field.value,id=++attempt;
  if(!text)return;
  try{
   await doc.defaultView.navigator.clipboard.writeText(text);
   if(id===attempt&&field.value===text)notice.textContent='Error report copied';
  }catch{
   if(id!==attempt||field.value!==text||actions.hidden)return;
   technical.querySelector('summary').after(get('failed-request-panel'));
   technical.open=true;
   get('failed-request-panel').querySelector('details').open=true;
   notice.textContent='Report selected. Press Ctrl+C or ⌘C to copy.';
   field.focus();field.select();
   doc.defaultView.requestAnimationFrame(()=>field.scrollIntoView({block:'nearest'}));
  }
 });
 get('review-details').querySelector('summary').textContent='Affected records';
 // Keep the reason and focus action visible, with the full evidence one click away.
 const banner=get('blocked-banner');
 banner.removeAttribute('style');
 diagnostic.before(banner);
 technical.querySelector('summary').textContent='Technical details';
 for(const child of [...diagnostic.children]){
  if(child!==technical)technical.append(child);
 }
 actions.addEventListener('toggle',event=>{
  if(event.target===technical||event.target===get('review-details'))actions.scrollTop=0;
 },true);
 // The workbench relocates these fields on its first render and mode changes.
 settings.addEventListener('beforetoggle',event=>{
  if(event.newState!=='open')return;
  if(prefs.parentElement!==settings)prefs.open=false;
  settings.append(get('transform-guides').closest('label'),prefs);
 });
 // Keep the live region outside the disclosure button so assistive technology
 // can announce messages even when the details are closed.
 const footer=doc.querySelector('footer'),source=get('status'),counts=get('counts');
 source.hidden=true;source.removeAttribute('role');
 const message=make('span','',source.textContent);
 message.id='nw-feedback';message.setAttribute('role','status');message.setAttribute('aria-atomic','true');
 const revision=get('revision').parentElement;
 const info=disclosure('map-info','Map details',footer),toggle=get('map-info');
 const summary=make('span','ri-map-totals'),full=make('p','ri-full-status');
 const infoLabel=make('span','ri-info-label','Map details');
 toggle.replaceChildren(summary,infoLabel);
 info.append(get('title'),counts,revision,get('history'),full);
 footer.replaceChildren(source,message,toggle,info,get('identity'));
 const syncTotals=()=>{summary.textContent=counts.textContent;};
 new doc.defaultView.MutationObserver(syncTotals).observe(counts,{childList:true});
 syncTotals();
 const syncMessage=()=>{
  full.textContent=message.textContent;
  full.dataset.level=message.dataset.level;
  full.hidden=message.scrollWidth<=message.clientWidth;
 };
 const watchMessage=new doc.defaultView.MutationObserver(syncMessage);
 const watchSize=new doc.defaultView.ResizeObserver(syncMessage);
 info.addEventListener('beforetoggle',event=>{
  watchMessage.disconnect();watchSize.disconnect();
  if(event.newState==='open'){
   syncMessage();watchSize.observe(message);
   watchMessage.observe(message,{childList:true,attributes:true,attributeFilter:['data-level']});
  }
 });
 const camera=make('div','ri-camera');camera.setAttribute('role','group');camera.setAttribute('aria-label','Map view');
 for(const key of ['fit','zoom-out','zoom','zoom-in'])camera.append(get(key));
 const add=make('button','');add.id='nw-add';add.type='button';add.title='Add to map';
 add.setAttribute('aria-label','Add to map');icon(add,'add');
 map.append(add,camera);
 const transform=make('section','ri-transform');
 const precise=make('details','ri-precise');precise.id='nw-precision';
 precise.append(make('summary','','Precision controls'),get('move-options'),get('rotate-options'),get('scale-options'));
 transform.append(get('tool-hint'),get('transform-extras'),get('tool-availability'),precise);
 const label=get('preview-label');
 const syncLabel=()=>label.classList.toggle('ri-duplicate',label.textContent==='Accepted city'||label.textContent===get('review-state').textContent);
 new doc.defaultView.MutationObserver(syncLabel).observe(label,{childList:true,subtree:true,characterData:true});
 syncLabel();
 get('selection-actions').after(transform);
 // Keep secondary commands mounted for existing shortcuts and inspector workflows.
 const more=make('details','ri-more');
 more.append(make('summary','','More tools'));
 get('advanced').before(more);
 function moveControl(key,target){
  const el=get(key),item=key==='paint-open'?el.parentElement:el.closest('label')||el;
  target.append(item);
  return item;
 }
 for(const [name,...keys] of [
  ['Selection','tool-groups','tool-vertices'],
  ['Networks','draw-path','tool-road-create','tool-road-shape','tool-road-topology','tool-frontage','bridge-toggle'],
  ['Appearance','paint-open','scatter-toggle','stamps-toggle','palette-open','style-open'],
  ['Workspace','tool-workspace','tool-protections','all-controls','open-api-playground'],
  ['Quick start','generation','playground','generate']
 ]){
  const section=make('section','');
  section.append(make('h3','',name));more.append(section);
  for(const key of keys)moveControl(key,section);
 }
 for(const key of ['tool-select','tool-measure','tool-land','water-toggle','draw-road'])moveControl(key,rail);
 function revealTool(event){
  const button=event.target.closest('button');if(!button)return;
  if(button.id.startsWith('nw-tool-')||button===get('all-controls')){
   doc.defaultView.requestAnimationFrame(()=>{
    if(button===get('tool-select'))aside.scrollTop=0;
    else if(button===get('all-controls')&&get('advanced').open)get('advanced').scrollIntoView({block:'start'});
    else if(button.getAttribute('aria-pressed')==='true'){
     const panel=aside.querySelector('.nw-road-panel:not([hidden])');
     if(panel)panel.scrollIntoView({block:'nearest'});
    }
   });
  }
 }
 rail.addEventListener('click',revealTool);
 more.addEventListener('click',revealTool);
 doc.body.classList.add('ri');
}
