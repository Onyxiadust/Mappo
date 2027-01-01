// RI-04A. Only describe and launch existing editor operations here.
const NW_ADD_GROUPS=[
 ['Structures',[
  ['building-functional','Functional building','A building that needs clear road access.'],
  ['building','Decorative building','A standalone building that needs no driveway.']
 ]],
 ['Land',[
  ['parcel','Parcel','Mark a plot of land for a property.'],
  ['settlement','Settlement','Define a settlement boundary around part of the map.'],
  ['region','Region','Define a region that can give buildings a shared appearance.']
 ]],
 ['Infrastructure',[
  ['road','Road','Draw a road with automatic water crossings.']
 ]],
 ['Nature',[
  ['forest','Forest','Open Vegetation and props to paint a visual grove of trees.'],
  ['lake','Lake','Draw a closed shoreline to create a lake.'],
  ['river','River','Trace a river route to form both banks.']
 ]]
];

function nwAddThumbnail(doc,kind){
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 76 38');svg.setAttribute('aria-hidden','true');
 function path(d,fill,stroke='none',width=1,dash=''){
  const p=doc.createElementNS(svg.namespaceURI,'path');
  for(const [k,v] of Object.entries({d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round'}))p.setAttribute(k,v);
  if(dash)p.setAttribute('stroke-dasharray',dash);
  svg.append(p);
 }
 function roof(x,y,w,h,light,dark){
  path('M'+(x+2)+' '+(y+3)+'h'+w+'v'+h+'h-'+w+'Z','#32423433');
  const half=h/2;
  path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',dark,'#65483a');
  path('M'+x+' '+y+'h'+w+'v'+half+'h-'+w+'Z',light);
  path('M'+x+' '+(y+half)+'h'+w,'none','#fff5d4',1.3);
 }
 const route='M-3 34Q21 34 31 21T79 4';
 const zone='M10 12L27 4 57 6 67 17 58 31 31 35 9 26Z';
 if(kind==='building-functional'||kind==='building'){
  if(kind==='building-functional'){
   path('M38 20V33M4 33H72','none','#b6a283',6);
   path('M4 33H72','none','#fffae6',1,'5 4');
   roof(22,4,32,20,'#e99d62','#b45437');
  }else{
   roof(23,9,28,20,'#7b9ba0','#48676e');
   path('M47 7h5v7h-5Z','#ffdda0','#685a4a');
  }
 }else if(kind==='parcel'){
  path('M16 8L56 4 62 29 22 34Z','#f1dc9c','#967331',1.6,'4 3');
  for(const pt of ['16 8','56 4','62 29','22 34'])path('M'+pt+'m-2 -2h4v4h-4Z','#fff','#876933');
 }else if(kind==='settlement'||kind==='region'){
  path(zone,kind==='region'?'#b0d8cd':'#e5d9b8','#477c67',1.5,'4 2');
  if(kind==='settlement'){
   path('M11 22L65 15M38 32L35 6','none','#fffaf0',3);
   for(const [x,y] of [[20,10],[42,7],[27,23],[46,20]])roof(x,y,10,6,'#dc9262','#9e573d');
  }else path('M27 5L34 18 23 31M34 18L65 16','none','#477c67',1.4);
 }else if(kind==='forest'){
  for(const [x,y] of [[24,5],[48,3],[37,10]]){
   path('M'+x+' '+y+'l-8 13h4l-7 9h22l-7-9h4Z','#51916a','#2a654d');
   path('M'+x+' '+y+'v22h11l-7-9h4Z','#26634c');
  }
 }else if(kind==='lake'){
  path('M13 19Q8 7 30 6T48 12Q68 10 65 22T43 31Q19 38 13 19Z','#80c4da','#388aa3',1.5);
  path('M21 16q5-3 10 0t10 0m-5 7q5-3 10 0t10 0','none','#e0f5ff',1.8);
 }else if(kind==='river'){
  const river='M12 -3C8 16 55 5 44 19S45 30 65 41';
  path(river,'none','#468eac',10);path(river,'none','#87cee2',7);
 }else if(kind==='road'){
  path(route,'none','#576464',10);path(route,'none','#9aa39d',7);
  path(route,'none','#fff6d6',1.3,'5 4');
 }
 return svg;
}

export function nwMountAddMenu(doc,launch,ready){
 const win=doc.defaultView,trigger=doc.getElementById('nw-add');
 function make(tag,text){
  const el=doc.createElement(tag);if(text)el.textContent=text;return el;
 }
 const style=make('style',`
 .ri #nw-add{position:absolute;top:10px;left:14px;z-index:5;display:grid;place-items:center;width:50px;height:50px;padding:0;box-sizing:border-box;background:#116a59;color:#fff;border:1px solid #0a594b;border-radius:14px;box-shadow:0 3px 10px #142b2733;cursor:pointer}
 .ri #nw-add svg{width:36px;height:36px;pointer-events:none}
 .ri #nw-add:hover,.ri #nw-add[aria-expanded=true]{background:#0b5045}
 .ri #nw-add:focus-visible{outline:3px solid #c79643;outline-offset:2px}
 .ri #nw-add+.ri-camera{left:74px;max-width:calc(100% - 86px)}
 @media(max-width:700px){
  .ri #nw-add{top:6px;left:6px;width:44px;height:44px;border-radius:12px}
  .ri #nw-add+.ri-camera{left:57px;max-width:calc(100% - 63px)}
 }
 #nw-add-menu{position:fixed;inset:auto;margin:0;width:min(326px,calc(100vw - 20px));padding:0;box-sizing:border-box;max-height:calc(100dvh - 20px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;border:1px solid #1e42382b;border-radius:15px;background:#fcfcf8;color:#183834;box-shadow:0 14px 40px #142d2a38;font:13px system-ui}
 #nw-add-menu::backdrop{background:#102e2912}
 #nw-add-menu h2{display:flex;align-items:center;justify-content:space-between;background:#163938;color:#fffaf0;margin:0;padding:11px 14px 11px 18px;font:650 16px system-ui;position:sticky;top:0;z-index:1}
 #nw-add-menu h2 button{background:#ffffff17;border:0;border-radius:7px;width:26px;height:26px;color:white;font:18px system-ui;cursor:pointer}
 #nw-add-menu h2 button:hover{background:#ffffff38}
 #nw-add-menu h3{margin:13px 16px 6px;color:#577069;font:700 10px system-ui;letter-spacing:1.25px;text-transform:uppercase}
 #nw-add-menu section{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin:0 14px}
 #nw-add-menu section button{min-width:0;display:grid;justify-items:center;align-content:start;gap:4px;padding:5px 2px 7px;border:1px solid #d7e2d9;background:#f3f6ee;border-radius:9px;font:600 12px/1.25 system-ui;color:#203d36;cursor:pointer}
 #nw-add-menu section button:only-child{display:flex;align-items:center;justify-content:center;gap:10px}
 #nw-add-menu section svg{width:76px;max-width:95%;height:38px}
 #nw-add-menu section button:hover,#nw-add-menu section button:focus-visible{border-color:#21816c;background:#e0f1e7}
 #nw-add-menu button:focus-visible{outline:2px solid #c79643;outline-offset:1px}
 #nw-add-menu p{margin:14px 0 0;padding:10px 16px;min-height:34px;line-height:17px;color:#45645c;background:#edf3ee;border-top:1px solid #dbe5dd;font-size:12px}
 @media(max-height:650px){#nw-add-menu section svg{height:28px}#nw-add-menu h3{margin-top:8px}#nw-add-menu p{margin-top:9px}}
 `);
 doc.head.append(style);
 const panel=make('dialog'),title=make('h2','Add to map'),close=make('button','×'),hint=make('p');
 panel.id='nw-add-menu';title.id='nw-add-title';panel.setAttribute('aria-labelledby',title.id);
 trigger.setAttribute('aria-controls',panel.id);trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
 close.type='button';close.setAttribute('aria-label','Close Add menu');close.onclick=()=>panel.close();
 title.append(close);panel.append(title);doc.body.append(panel);
 const help='Choose an item to start placing or drawing it on the map.';
 for(const [group,items] of NW_ADD_GROUPS){
  const row=make('section'),label=make('h3',group);
  panel.append(label,row);
  for(const [kind,name,description] of items){
   const b=make('button');b.type='button';b.id='nw-add-'+kind;
   b.append(nwAddThumbnail(doc,kind),make('span',name));b.setAttribute('aria-description',description);
   b.onpointerenter=b.onfocus=()=>{hint.textContent=description;};
   b.onpointerleave=b.onblur=()=>{hint.textContent=help;};
   b.onclick=()=>{panel.close();if(ready())launch(kind);};
   row.append(b);
  }
 }
 panel.append(hint);
 function position(){
  if(!panel.open)return;
  const r=trigger.getBoundingClientRect();
  panel.style.left=Math.max(10,Math.min(r.right+20,win.innerWidth-panel.offsetWidth-10))+'px';
  panel.style.top=Math.max(10,Math.min(r.top,win.innerHeight-panel.offsetHeight-10))+'px';
 }
 trigger.onclick=()=>{
  if(!ready())return;
  hint.textContent=help;panel.showModal();trigger.setAttribute('aria-expanded','true');
  panel.scrollTop=0;position();
 };
 panel.onclose=()=>trigger.setAttribute('aria-expanded','false');
 panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();panel.close();}};
 panel.onpointerdown=e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
 };
 win.addEventListener('resize',position);
}
