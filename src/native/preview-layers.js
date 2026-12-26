import {NW_ADMIN_LAYERS} from './preview-administration.js';

const names={building:'Buildings',road:'Roads',bridgeSpan:'Bridges',junction:'Junctions',accessPath:'Access paths',parcel:'Parcels',region:'Regions',settlement:'Settlements',waterBody:'Water',terrainBand:'Terrain'};
const icons={
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 hidden:'M3 3l18 18M9 5.5Q16 3 22 12l-3 4M5 8l-3 4q6 9 14 6',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 open:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 14v3',
 isolate:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 close:'M6 6l12 12M18 6L6 18'
};
export function nwMountLayers(doc,canvas,state,change){
 const bar=doc.querySelector('.ri-camera'),wrap=canvas.parentElement;
 function make(tag,parent,text=''){
  const n=doc.createElement(tag);n.textContent=text;parent.append(n);return n;
 }
 function button(parent,id,text,click){
  const b=make('button',parent,text);b.id='nw-'+id;b.type='button';b.onclick=click;return b;
 }
 function icon(b,key,title){
  if(b.dataset.icon===key&&b.title===title)return;
  b.dataset.icon=key;
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg'),path=doc.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',icons[key]);svg.append(path);b.replaceChildren(svg);
  b.title=title;b.setAttribute('aria-label',title);
 }
 const css=make('style',doc.head);
 css.textContent=`
 .ri #nw-view-layers,.ri #nw-layer-restore{display:flex;align-items:center;gap:6px;height:30px}
 .ri #nw-view-layers[aria-expanded=true],.ri #nw-layer-restore{background:#126b58;color:white}
 .ri #nw-view-layers[data-filtered=true]::after{content:'';width:6px;height:6px;background:#da9435;border-radius:50%}
 .ri #nw-layer-restore[hidden],.ri #nw-layer-panel[hidden]{display:none}
 #nw-layer-panel{position:absolute;z-index:25;left:12px;width:min(326px,calc(100% - 24px));box-sizing:border-box;overflow:auto;color:#193f38;background:#fffef7;border:1px solid #224f4233;border-radius:13px;box-shadow:0 8px 28px #0c2e2933;font:600 14px/1.25 system-ui}
 #nw-layer-panel svg,#nw-view-layers svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
 #nw-layer-panel button{display:grid;place-items:center;background:none;border:0;cursor:pointer;border-radius:7px;color:inherit;font:inherit;padding:0;min-width:32px;height:31px}
 #nw-layer-panel button:hover{background:#e0eee7;color:#075a48}
 #nw-layer-panel button:focus-visible{outline:2px solid #c68731}
 #nw-layer-panel button:disabled{opacity:.45;cursor:default}
 #nw-layer-panel>div{display:flex;align-items:center;gap:3px;padding:3px 10px}
 #nw-layer-panel>div:first-child{position:sticky;top:0;background:#153c38;color:white;font-size:16px;justify-content:space-between;padding:7px 10px 7px 16px;z-index:1}
 #nw-layer-panel>div:last-child{border-top:1px solid #cedcd3;justify-content:space-between;padding:7px 12px;color:#106656;font-size:13px}
 #nw-layer-panel>div:last-child button{padding:0 6px}
 #nw-layer-panel .layer-row{border-bottom:1px solid #25423810}
 #nw-layer-panel .layer-row span{flex:1;padding-left:6px}
 #nw-layer-panel .layer-row small{color:#61716e;font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;margin-right:8px}
 #nw-layer-panel .layer-row[data-muted=true]{color:#788882;background:#f4f5f0}
 #nw-layer-panel .layer-row[data-solo=true]{background:#e1f0e8}
 #nw-layer-panel button[aria-pressed=true]{color:#8e4a15;background:#fae9cd}
 #nw-layer-panel button[data-action=isolate][aria-pressed=true]{background:#126b58;color:white}
 @media(max-width:780px){#nw-view-layers span{display:none}}
 `;
 const panel=make('section',wrap);panel.id='nw-layer-panel';panel.hidden=true;
 panel.setAttribute('aria-label','Map layers');
 const trigger=button(bar,'view-layers','',()=>panel.hidden?open():close());
 icon(trigger,'layers','Layers');make('span',trigger,'Layers');
 trigger.setAttribute('aria-controls',panel.id);trigger.setAttribute('aria-expanded','false');
 const restore=button(bar,'layer-restore','',()=>change('restore'));restore.hidden=true;
 const header=make('div',panel,'Layers');
 icon(button(header,'layers-close','',()=>close(true)),'close','Close layers');
 const rows=[];
 for(const [kind,name] of Object.entries(names)){
  if(!NW_ADMIN_LAYERS.includes(kind))continue;
  const row=make('div',panel);row.className='layer-row';
  make('span',row,name);const count=make('small',row);
  function action(key){
   const b=button(row,'layer-'+key+'-'+kind,'',()=>change(key==='eye'?(state.hidden.has(kind)?'show':'hide'):key,kind));
   b.dataset.action=key;return b;
  }
  rows.push({kind,name,row,count,eye:action('eye'),lock:action('lock'),solo:action('isolate')});
 }
 const footer=make('div',panel);
 const all=button(footer,'layers-show','Show all',()=>change(state.solo?'restore':'showAll'));
 const unlock=button(footer,'layers-unlock','Unlock all',()=>change('unlockAll'));
 function sync(counts){
  for(const r of rows){
   const {kind,name}=r,hidden=state.hidden.has(kind),locked=state.locked.has(kind),solo=state.solo===kind;
   if(counts)r.count.textContent=(counts[kind]||0).toLocaleString();
   r.row.dataset.muted=hidden;r.row.dataset.solo=solo;
   icon(r.eye,hidden?'hidden':'eye',(hidden?'Show ':'Hide ')+name);
   r.eye.disabled=!!state.solo;
   if(state.solo)r.eye.title='Exit isolation to change visibility';
   icon(r.lock,locked?'lock':'open',(locked?'Unlock ':'Lock ')+name);
   icon(r.solo,'isolate',solo?'Restore previous visibility':'Isolate '+name);
   r.lock.setAttribute('aria-pressed',locked);r.solo.setAttribute('aria-pressed',solo);
  }
  trigger.dataset.filtered=!!state.excluded.size;
  restore.hidden=!state.solo;restore.textContent=state.solo?names[state.solo]+' only  ×':'';
  restore.title='Exit isolation and restore previous visibility';
  all.textContent=state.solo?'Exit isolation':'Show all';
  all.disabled=!state.hidden.size;unlock.disabled=!state.locked.size;
  if(!panel.hidden)position();
 }
 function position(){
  const top=bar.offsetTop+bar.offsetHeight+7;
  panel.style.top=top+'px';panel.style.maxHeight='calc(100% - '+(top+10)+'px)';
 }
 function open(){panel.hidden=false;trigger.setAttribute('aria-expanded','true');position();header.querySelector('button').focus({preventScroll:true});}
 function close(focus=false){panel.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus();}
 doc.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target)&&e.target!==restore)close();},true);
 doc.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}
 },true);
 doc.defaultView.addEventListener('resize',position);
 return {sync,close};
}
