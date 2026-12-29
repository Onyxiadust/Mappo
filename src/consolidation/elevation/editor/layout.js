// layout · preview-workbench.js


export function nwArrangeEditor(doc,shortcut,openDesktop){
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
 .ri #nw-operation:not([hidden]){display:flex;align-items:center;gap:9px;flex:1;color:#215b50;font-weight:600}
 .ri #nw-operation progress{width:clamp(36px,8vw,100px);height:7px;accent-color:#116957}
 .ri #nw-operation:not([hidden])~*{display:none}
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
 .ri .nw-document>button:enabled:hover{background:#325451;color:white}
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
 .ri #nw-guide svg{color:#eed29b}
 .ri #nw-guide-panel{width:min(396px,100vw - 20px);padding:0;overscroll-behavior:contain}
 .ri #nw-guide-panel h2{position:sticky;top:0;margin:0;display:flex;align-items:center;justify-content:space-between;padding:11px 14px 11px 19px;background:#193e3a;color:#fffdf6;font-size:17px;letter-spacing:-.3px}
 .ri #nw-guide-close{background:transparent;border:none;color:inherit;padding:6px;display:flex}
 .ri #nw-guide-close:hover{background:#ffffff26}
 .ri #nw-guide-panel h3{font:700 10.5px/1.4 system-ui;letter-spacing:1.25px;text-transform:uppercase;color:#8b5b1e;margin:0 18px;padding:13px 0 3px}
 .ri #nw-guide-panel p{display:flex;align-items:flex-start;gap:12px;line-height:1.4;margin:0;padding:6px 18px;color:#384f4a}
 .ri #nw-guide-panel p svg{margin-top:1px;color:var(--jade);width:18px;height:18px}
 .ri #nw-guide-panel p:last-child{padding-bottom:16px}
 .ri #nw-guide-panel strong{font-weight:650;color:var(--ink)}
 .ri #nw-guide-panel kbd{font:650 12px/1.25 system-ui;color:#164b42;background:#e7f2ed;border:1px solid #bed6cb;border-bottom-width:2px;border-radius:4px;padding:0 5px;white-space:nowrap}
 @media(max-width:800px){.ri .nw-document #nw-guide{font-size:0;gap:0;padding:7px}}
 .ri .ri-reference-link{display:flex;align-items:center;gap:10px;background:#edf5ef;border:1px solid #c9ddd3;color:#125a4c;font:650 13px/1.4 system-ui;width:100%;padding:8px 12px;cursor:pointer}
 .ri #nw-guide-panel .ri-reference-link{padding:9px 18px;border-width:0 0 1px;border-radius:0}
 .ri .ri-reference-link kbd{margin-left:auto}
 .ri .ri-reference-link:enabled:hover{background:#deeee6}
 .ri #nw-controls{background:var(--paper);color:var(--ink);padding:0;border:0;border-radius:15px;box-shadow:0 18px 70px #0b242b55;width:min(792px,100vw - 24px);max-width:none;max-height:calc(100dvh - 24px);font:14px/1.4 system-ui;overscroll-behavior:contain}
 .ri #nw-controls::backdrop{background:#0b282d6b}
 .ri #nw-controls[open]{display:flex;flex-direction:column;overflow:hidden}
 .ri #nw-controls .ri-reference-top{background:#193e3a;color:#fffdf6;display:flex;align-items:center;gap:12px;padding:13px 16px 13px 22px;margin:0;font-size:18px;letter-spacing:-.25px}
 .ri #nw-controls h2{font:inherit;font-weight:700;margin:0}
 .ri #nw-controls kbd.ri-reference-arrow{font:700 16px/.98 system-ui}
 .ri #nw-controls .ri-key-name{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap}
 .ri #nw-controls svg{width:19px;height:19px;color:var(--jade);flex:none}
 .ri #nw-controls .ri-reference-top>svg{color:#efd098;width:24px;height:24px}
 .ri #nw-controls-close{display:flex;padding:7px;margin-left:auto;background:transparent;cursor:pointer;border:none;border-radius:6px}
 .ri #nw-controls-close svg{color:white}
 .ri #nw-controls-close:hover{background:#ffffff28}
 .ri #nw-controls :focus-visible{outline:3px solid #d49b43;outline-offset:-3px}
 .ri #nw-controls .ri-reference-grid{overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 32px;padding:20px 24px;scrollbar-width:thin}
 .ri #nw-controls h3{display:flex;align-items:center;gap:9px;color:#145348;font-size:15px;margin:0 0 6px}
 .ri #nw-controls dl{margin:0}
 .ri #nw-controls dl>div{display:flex;align-items:center;justify-content:space-between;gap:5px 10px;flex-wrap:wrap;padding:5px 0;min-height:24px;border-bottom:1px solid #dce5df}
 .ri #nw-controls dt{font-weight:500}
 .ri #nw-controls dd{margin:0 0 0 auto;display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:end;color:#50645e;font-size:12px}
 .ri #nw-controls kbd,.ri .ri-reference-link kbd{display:inline-block;padding:2px 6px;min-width:10px;border:1px solid #c6d7cd;border-bottom-width:2px;border-radius:5px;background:#f1f6f2;text-align:center;font:650 12px/1.3 system-ui;color:#1f5146;white-space:nowrap}
 .ri #nw-controls .ri-reference-note{display:flex;justify-content:space-between;gap:5px 12px;flex-wrap:wrap;background:#eef4ef;margin:0;padding:12px 24px;color:#395750;font-size:13px}
 @media(max-width:760px){.ri #nw-controls .ri-reference-grid{grid-template-columns:minmax(0,1fr);gap:18px;padding:14px 16px}.ri #nw-controls .ri-reference-top{padding:10px 12px;font-size:16px}.ri #nw-controls .ri-reference-note{padding:10px 16px}}
 @media(max-height:380px){.ri #nw-controls .ri-reference-note{display:none}}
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
  .ri .ri-dropdown{top:54px}
 }
 @media(max-width:700px){
  .ri .nw-document h1{font-size:0;gap:0;padding-right:6px;margin:0}
  .ri .nw-document #nw-generation-studio{font-size:11px;padding:7px;margin:0}
  .ri .ri-camera{left:6px;top:6px}.ri main aside{max-width:calc(100% - 12px);min-width:0;right:6px}
 }
 @media(max-width:540px){
  .ri .nw-document #nw-save{display:none}
  .ri .ri-map-name{visibility:hidden;width:0}
 }
 @media(max-width:420px){
  .ri .nw-document #nw-generation-studio{font-size:0;gap:0}
  .ri .nw-document{gap:2px;padding-inline:4px}
 }
 `;
 doc.head.append(style);
 const paths={
  keyboard:'M2 5h20v14H2zM6 9h.2M10 9h.2M14 9h.2M18 9h.2M6 12h.2M10 12h.2M14 12h.2M18 12h.2M8 15h8',
  guide:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  close:'M6 6l12 12M6 18L18 6',
  house:'M2 11l10-8 10 8M5 9v12h14V9M10 21v-7h4v7',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  points:'M3 15h4v4H3zM10 4h4v4h-4zM17 15h4v4h-4zM6 15l5-7m2 0 5 7M7 17h10',
  mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM5 10h14M12 2v8m3-4 1 1',
  hills:'M2 17q5-10 10-6t10-1M2 12Q7 2 12 6t10-1M2 22q5-10 10-6t10-1',
  settings:'M10 2h4l.6 2.6 2 .9 2.4-1.3 2.8 3-1.4 2.2.8 2.1 2.3.6-.4 3.6-2.6.3-1.2 2 1 2.2-3.4 2-1.8-1.9-2.2.3-1.1 2.2-3.6-1 .1-2.5-1.9-1.3-2.3.8-1.8-3.4 2-1.7-.2-2.3-2.4-1 .9-3.6 2.6.1L7 5.5 9.4 4.6zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
  samples:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6 2V5',
  open:'M3 18V5h7l2 3h9v3M2 20l4-9h16l-4 9z',
  'png-open':'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6M21 11H10q-7 0-7 8',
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
 doc.title='MappoStudio';
 heading.title='MappoStudio';heading.textContent='MappoStudio';
 get('map').setAttribute('aria-label','Editable map');
 aside.setAttribute('aria-label','Object settings');icon(heading,'generation-studio');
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
 if(doc.defaultView.location.protocol==='mappo:'){
  const as=navButton('file-save-as','Save As…');
  icon(as,'save');get('file-save').after(as);
  as.title='Save this map to a new file and use it for future saves (Ctrl+Shift+S)';
  get('file-save').title='Save the current map (Ctrl+S)';
  get('file-open').title='Open a map from disk (Ctrl+O)';
  const bridge=doc.defaultView.mappoFiles;
  const recent=navButton('file-recent','Recent maps…'),inspect=navButton('file-inspect','View export…');
  get('file-open').after(recent);files.append(inspect);
  icon(recent,'open');icon(inspect,'png-open');
  recent.setAttribute('aria-haspopup','dialog');inspect.setAttribute('aria-haspopup','dialog');
  const panel=make('dialog','desktop-files'),heading=make('h2',''),body=make('div',''),note=make('p','');
  panel.id='nw-desktop-files';heading.id='nw-desktop-files-title';
  panel.setAttribute('aria-labelledby',heading.id);note.setAttribute('role','status');
  panel.style.cssText='width:min(580px,90vw);border:1px solid #a4b2a5;border-radius:15px;background:#faf9f1;padding:22px;color:#193b34;max-height:80vh;overflow:auto';
  heading.style.cssText='margin:0 0 16px;font-size:20px';
  const close=navButton('desktop-close','Close');close.onclick=()=>panel.close();
  panel.append(heading,body,note,close);doc.body.append(panel);
  let serial=0,previewUrl=null;
  panel.addEventListener('close',()=>{
   serial++;body.replaceChildren();
   if(previewUrl)doc.defaultView.URL.revokeObjectURL(previewUrl);
   previewUrl=null;
  });
  function display(title){
   files.hidePopover();get('file').focus();heading.textContent=title;
   body.replaceChildren();note.textContent='';panel.showModal();
  }
  function action(parent,label,fn){
   const b=make('button','',label);
   b.type='button';b.onclick=fn;b.style.cssText='padding:7px 10px;border-radius:7px;overflow-wrap:anywhere';
   parent.append(b);return b;
  }
  async function refresh(actionName='list',id){
   const ticket=++serial;
   try{
    const result=await bridge.recent(actionName,id);
    if(!panel.open||ticket!==serial)return;
    if(!result?.ok)throw Error();
    body.replaceChildren();
    note.textContent=result.items.length?'Previous copies open separately. Clearing history keeps your maps and backups.':'No recent maps on this device.';
    // Use list order only for presentation. The original opaque ID still
    // selects the file, and the native dialog alone shows its folder.
    const names=result.items.map(item=>item.name.normalize('NFC').toLowerCase());
    if(new Set(names).size!==names.length)
     note.textContent+=' Matching names are numbered by last use, newest first. Check the folder when opening.';
    for(const [index,item] of result.items.entries()){
     const key=names[index],first=names.indexOf(key);
     const number=names.slice(0,index+1).filter(name=>name===key).length;
     const label=first===names.lastIndexOf(key)?item.name:item.name+' · Recent '+number;
     const row=make('div','');
     row.style.cssText='display:flex;align-items:center;gap:7px;padding:7px 0;border-bottom:1px solid #d5ddd5';
     const open=previous=>{panel.close();openDesktop(item.id,previous)};
     const file=action(row,label,()=>open(false));
     file.style.cssText+=';flex:1;text-align:left;font-weight:600;min-width:0';
     if(item.previous)action(row,'Previous copy',()=>open(true)).setAttribute('aria-label','Previous copy of '+label);
     const remove=action(row,'Remove',()=>refresh('forget',item.id));
     remove.setAttribute('aria-label','Remove '+label+' from recent maps');
     body.append(row);
    }
    if(result.items.length){
     const clear=action(body,'Clear history',()=>refresh('clear'));
     clear.id='nw-recent-clear';clear.style.marginTop='14px';
    }
   }catch{if(panel.open&&ticket===serial)note.textContent='Recent maps unavailable. Use Open map to browse.'}
  }
  recent.onclick=()=>{display('Recent maps');refresh()};
  inspect.onclick=()=>{
   display('View an export');
   note.textContent='Open a read-only preview. Your map stays open. Load presets in Generation Studio.';
   const choose=async kind=>{
    const ticket=++serial;
    try{
     const result=await bridge.importAsset(kind);
     if(ticket!==serial||!panel.open||result?.cancelled)return;
     if(!result?.ok)throw Error();
     if(kind==='png'){
      const image=make('img','');
      image.alt=result.name;image.style.cssText='display:block;width:100%;max-height:50vh;object-fit:contain';
      previewUrl=doc.defaultView.URL.createObjectURL(new Blob([result.bytes],{type:'image/png'}));
      image.src=previewUrl;await image.decode();
      if(!panel.open||ticket!==serial)return;
      body.replaceChildren(image);
      note.textContent=result.name+' · '+image.naturalWidth+' × '+image.naturalHeight+' px';
     }else{
      const report=JSON.parse(new TextDecoder().decode(result.bytes));
      const summary=make('p','',result.name);
      const description=make('p','',report.format==='mappo-bug-report'?'Map bug report · Schema '+Number(report.schemaVersion):
       'Recorded incidents · '+(Array.isArray(report.incidents)?report.incidents.length:0));
      body.replaceChildren(summary,description);
      const raw=make('pre','',JSON.stringify(report,null,2).slice(0,12000));
      raw.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto';
      body.append(raw);note.textContent='Read-only excerpt · No maps or actions were imported.';
     }
    }catch{if(panel.open&&ticket===serial)note.textContent='Could not read this export. Check the file type and try again.'}
   };
   action(body,'Open PNG…',()=>choose('png'));
   action(body,'Open diagnostics…',()=>choose('diagnostics')).style.marginLeft='8px';
  };
 }
 const samples=navButton('file-samples','Sample worlds…');
 icon(samples,'samples');samples.setAttribute('aria-haspopup','dialog');
 get('file-open').after(samples);
 // The existing File action retains the PNG command by reference.
 // Neither shortcut belongs in the document bar or keyboard order.
 get('png-open').remove();
 get('inspector-toggle').remove();
 const mapName=make('span','ri-map-name');mapName.id='nw-map-name';
 for(const [key,name] of [['save','Save map'],['undo','Undo'],['redo','Redo'],['generation-studio','Generation Studio']]){
  const el=get(key);
  if(key==='generation-studio'){
   bar.append(mapName);el.removeAttribute('style');
   const guide=disclosure('guide','Quick start'),trigger=get('guide');
   icon(trigger,'guide');
   const title=make('h2','','Quick start'),close=navButton('guide-close','Close quick start');
   close.textContent='';icon(close,'close');title.append(close);guide.append(title);
   close.addEventListener('click',()=>{guide.hidePopover();trigger.focus({preventScroll:true})});
   // Read the applied bindings on every opening, including after a reset.
   const keys=[];
   function keycap(name){
    const cap=make('kbd','');keys.push([cap,name]);return cap;
   }
   guide.addEventListener('beforetoggle',event=>{
    if(event.newState!=='open')return;
    for(const [cap,name] of keys)cap.textContent=shortcut(name);
    guide.scrollTop=0;
   });
   const bold=text=>make('strong','',text);
   function hint(symbol,...parts){
    const line=make('p',''),text=make('span','');
    text.append(...parts);line.append(text);icon(line,symbol);guide.append(line);
   }
   guide.append(make('h3','','Create'));
   hint('generation-studio','Open ',bold('Generation Studio'),'. Choose ',bold('Use world'),' when you like the preview.');
   hint('house','Choose ',bold('+ → Decorative building'),', then click level ground. A ',bold('Functional building'),' also needs road access.');
   hint('hills','Choose ',bold('+ → Mountain'),'. Draw on one level and click the first point to close the outline.');
   guide.append(make('h3','','Edit on the map'));
   hint('move','Select an object. Hold ',keycap('move'),' and drag to move it. Drag without the key to pan.');
   hint('points','Select a road or shape. Press ',keycap('vertices'),' to edit vertices. Drag a point or click ',bold('+'),' on an edge.');
   hint('mouse',bold('Right-click'),' an object for its actions. Press ',make('kbd','','Esc'),' to close the menu.');
   guide.append(make('h3','','Keep your work'));
   if(get('file-save-as'))hint('save',bold('File → Save map'),' writes your applied changes. Use ',bold('Save As…'),' to switch files.');
   else hint('save',bold('File → Save map'),' downloads an editable file. Reopen it with ',bold('File → Open map'),'.');
   hint('png-open',bold('File → Export PNG'),' creates an image. Wait for the preview, then choose ',bold(get('file-save-as')?'Save PNG…':'Download PNG'),'.');
  }
  el.textContent=name;el.title=name;el.setAttribute('aria-label',el.title);
  icon(el,key);bar.append(el);
 }
 const settings=disclosure('settings','Settings');
 icon(get('settings'),'settings');
 const prefs=get('preferences');
 prefs.querySelector('summary').textContent='Keyboard shortcuts';
 const instructions=prefs.querySelectorAll(':scope > p');
 instructions[0].textContent='Choose a different key for each action. Use letters A–Y or arrow keys. For each direction you can enter two keys separated by a comma. Esc, Shift, Delete and Ctrl/Cmd+Z stay fixed.';
 get('pref-save').previousElementSibling.textContent='Saving also remembers your movement step and snapping settings. Permissions and removal choices stay with this session.';
 get('pref-move').closest('label').firstChild.textContent='Hold to move ';
 get('pref-cycle').closest('label').firstChild.textContent='Cycle overlapping objects ';
 get('pref-apply').closest('label').firstChild.textContent='Apply a change ';
 settings.append(make('strong','','Editor settings'),get('auto-commit-gesture').closest('label'));

 // Share one read-only sheet across both entry points. Rebuild only on
 // demand, from applied bindings rather than unsaved preference fields.
 const controls=make('dialog',''),controlsTitle=make('h2','','Controls & shortcuts');
 controls.id='nw-controls';controlsTitle.id='nw-controls-title';
 controls.setAttribute('aria-labelledby',controlsTitle.id);
 const dismiss=navButton('controls-close','Close controls and shortcuts');
 dismiss.textContent='';dismiss.autofocus=true;icon(dismiss,'close');
 const top=make('div','ri-reference-top');icon(top,'keyboard');top.append(controlsTitle,dismiss);
 const grid=make('div','ri-reference-grid'),note=make('p','ri-reference-note');
 grid.tabIndex=0;grid.setAttribute('role','region');grid.setAttribute('aria-label','Main editor controls');
 note.append(make('span','','Change keys in Settings → Keyboard shortcuts.'),make('span','','? or Esc to close'));
 controls.append(top,grid,note);doc.body.append(controls);
 dismiss.addEventListener('click',()=>controls.close());
 controls.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='?'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing){
   e.preventDefault();if(!e.repeat)controls.close();
  }
 });
 function section(symbol,label){
  const group=make('section',''),title=make('h3','',label),list=make('dl','');
  icon(title,symbol);group.append(title,list);grid.append(group);
  return (action,...keys)=>{
   const row=make('div',''),binding=make('dd','');
   for(const key of keys){
    if(['+','/','or'].includes(key))binding.append(make('span','',key));
    else{
     const cap=make('kbd','',key);
     const arrow={'Arrow UP':'↑','Arrow DOWN':'↓','Arrow LEFT':'←','Arrow RIGHT':'→'}[key];
     if(arrow){
      const glyph=make('span','',arrow);glyph.setAttribute('aria-hidden','true');
      cap.className='ri-reference-arrow';cap.title=key;
      cap.replaceChildren(glyph,make('span','ri-key-name',key));
     }
     binding.append(cap);
    }
   }
   row.append(make('dt','',action),binding);list.append(row);
  };
 }
 function showControls(){
  if(controls.open||doc.querySelector('dialog[open]'))return;
  grid.replaceChildren();
  const direction=name=>shortcut(name).split(' / ').flatMap((v,i)=>i?['or',v]:[v]);
  const claimed=['cycle','move','vertices','pivot','axisX','axisY','up','down','left','right','apply']
   .flatMap(name=>shortcut(name).split(' / '));
  const mod=/Mac|iPhone|iPad/.test(doc.defaultView.navigator.platform)?'Cmd':'Ctrl';
  const view=section('hills','Navigate');
  view('Pan the map','Drag');view('Zoom at pointer','Wheel');
  view('Fit world','0');
  view('Fit selection',claimed.includes('F')?'Fit selection button':'F');
  view('Toggle minimap',claimed.includes('M')?'Minimap button':'M');
  view('Previous / next view','[','/',']');
  const select=section('mouse','Select & move');
  select('Select / open actions','Click','/','Right-click');
  select('Toggle selection','Shift','+','Click');
  select('Cycle overlapping objects',shortcut('cycle'));
  select('Move selection',shortcut('move'),'+','Drag');
  select('Lock axis before dragging',shortcut('axisX'),'/',shortcut('axisY'));
  select('Reset pivot',shortcut('pivot'));
  const shape=section('points','Draw & reshape');
  shape('Toggle vertex editing',shortcut('vertices'));
  shape('Insert vertex','Click + on edge');
  shape('Nudge up / down',...direction('up'),'/',...direction('down'));
  shape('Nudge left / right',...direction('left'),'/',...direction('right'));
  shape('Remove last drawn point','Backspace');
  shape('Rotate building while placing','R');
  const edit=section('undo','Edit & review');
  edit('Apply reviewed edit',shortcut('apply'));edit('Cancel or exit','Esc');
  edit('Copy / paste on map',mod,'+','C','/',mod,'+','V');
  edit('Duplicate selection','Ctrl','+','D');
  edit('Delete selection or vertex','Delete');
  edit('Undo / redo',mod,'+','Z','/',mod,'+','Shift','+','Z');
  controls.showModal();grid.scrollTop=0;
 }
 function linkControls(id,owner,trigger){
  const button=navButton(id,'Controls & shortcuts');
  button.className='ri-reference-link';button.title='Controls & shortcuts (?)';
  button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',controls.id);
  button.setAttribute('aria-keyshortcuts','?');icon(button,'keyboard');
  button.append(make('kbd','','?'));
  button.addEventListener('click',()=>{
   owner.hidePopover();trigger.focus({preventScroll:true});showControls();
  });
  return button;
 }
 get('guide-close').parentElement.after(linkControls('guide-controls',get('guide-panel'),get('guide')));
 prefs.querySelector('summary').after(linkControls('pref-controls',settings,get('settings')));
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
 get('review-details').querySelector('summary').textContent='Changes to the map';
 // Keep the reason and focus action visible, with the full evidence one click away.
 const banner=get('blocked-banner');
 banner.removeAttribute('style');
 diagnostic.before(banner);
 technical.querySelector('summary').textContent='Technical details';
 for(const child of [...diagnostic.children]){
  if(child!==technical)technical.append(child);
 }
 const evidence=get('diagnostic-evidence'),references=make('details');
 references.id='nw-review-evidence';
 get('diagnostic-focus').after(references);
 references.append(make('summary','','Technical details'),evidence);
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
 revision.firstChild.textContent='Map version ';
 get('selected-id').hidden=true;
 get('details').closest('details').querySelector('summary').textContent='More object settings';
 get('diagnostic-evidence-empty').previousElementSibling.textContent='Objects involved';
 get('diagnostic-evidence-empty').textContent='No specific object was identified.';
 get('diagnostic-focus').textContent='Show affected objects';
 get('diagnostic-records').nextElementSibling.textContent='Red · shape   Amber · access or links   Blue · permissions   Purple · proposed change   Orange · removal';
 const info=disclosure('map-info','Map details',footer),toggle=get('map-info');
 const summary=make('span','ri-map-totals'),full=make('p','ri-full-status');
 const infoLabel=make('span','ri-info-label','Map details');
 toggle.replaceChildren(summary,infoLabel);
 info.append(get('title'),counts,revision,get('history'),full);
 const operation=make('span'),activity=make('progress'),phase=make('span');
 operation.id='nw-operation';phase.id='nw-operation-label';operation.hidden=true;
 operation.setAttribute('role','status');operation.setAttribute('aria-atomic','true');
 activity.setAttribute('aria-labelledby',phase.id);operation.append(activity,phase);
 footer.replaceChildren(source,operation,message,toggle,info,get('identity'));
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
 return showControls;
}
