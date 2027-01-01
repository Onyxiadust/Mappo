// editor · library
import {
  NW_ADD_GROUPS, nwAddThumbnail,
} from "../../elevation/editor/add-menu.js";
import {
  blooms,
} from "../art/garden.js";
import {
  cargoLine,
} from "../catalog/trade.js";
import {
  dailyDefs,
} from "../catalog/daily.js";
import {
  decorAliases, decorBook, decorCategoryHelp, decorCategoryLabels, decorStyles,
} from "../catalog/choices.js";
import {
  decorTabs,
} from "../catalog/menu.js";
import {
  decorThumb,
} from "../art/thumbnail.js";
import {
  farmLine,
} from "../catalog/farms.js";
import {
  fortWall,
} from "../catalog/fortifications.js";
import {
  linearDecor,
} from "../geometry/lines.js";
import {
  wildLine,
} from "../catalog/wilderness.js";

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
 const openDecor=make('button'),glyph=make('span','❧'),arrow=make('span','›');
 openDecor.id='nw-add-decorations';openDecor.type='button';
 glyph.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');
 openDecor.append(glyph,make('span','Decorations'),arrow);
 const heading=make('h2'),back=make('button','‹'),done=make('button','×');
 heading.append(back,make('span','Decorations'),done);
 back.type=done.type='button';back.setAttribute('aria-label','Back to Add to map');done.setAttribute('aria-label','Close Decorations');
 const nav=make('div'),grid=make('section'),tabs=[],thumbs=new Map();
 nav.className='decor-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Decoration types');
 grid.className='decor-grid';grid.id='nw-decor-grid';grid.setAttribute('role','tabpanel');
 const extra=make('style',`
 #nw-add-decorations{display:flex;align-items:center;gap:10px;margin:12px 14px 0;width:calc(100% - 28px);padding:7px 14px;border-radius:9px;border:1px solid #b4cec1;background:#e8f2e9;color:#173e36;font:650 14px system-ui;cursor:pointer}
 #nw-add-decorations:hover{background:#d5ebdd}
 #nw-add-decorations span:first-child,#nw-add-decorations span:last-child{font:24px/1.1 Georgia;color:#176b56}
 #nw-add-decorations span:last-child{margin-left:auto}
 #nw-add-menu .decor-tabs{display:flex;margin:6px 14px 12px;border-bottom:1px solid #cbdacf}
 #nw-add-menu .decor-tabs button{flex:1;cursor:pointer;border:0;background:transparent;border-bottom:3px solid transparent;padding:9px 1px;color:#47645d;font:600 13px system-ui}
 #nw-add-menu .decor-tabs button[aria-selected=true]{border-color:#15705b;color:#125744}
 #nw-add-menu .decor-grid{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 #nw-add-menu .decor-grid button{padding:7px 2px 10px;gap:6px}
 #nw-add-menu .decor-grid canvas{width:100%;height:clamp(44px,10vh,74px);object-fit:contain;display:block;pointer-events:none}
 `);
 doc.head.append(extra);
 panel.append(openDecor,hint);
 const rootNodes=Array.from(panel.childNodes);
 const {state,save}=decorBook(doc),catalog=decorTabs.flatMap(([category,items])=>items.map(([kind,name,tip])=>({kind,name,tip,category})));
 const search=make('input'),picker=make('select'),body=make('div'),controls=make('div'),headingText=heading.childNodes[1];
 const button=(name,action)=>{const b=make('button',name);b.type='button';b.onclick=action;return b;};
 search.type='search';search.placeholder='Search decorations';search.setAttribute('aria-label',search.placeholder);
 search.id='nw-decor-search';search.autocomplete='off';
 picker.id='nw-decor-category';picker.setAttribute('aria-label','Category');
 body.className='decor-body';controls.className='decor-controls';
 for(const [value,name] of [['','All categories'],...decorTabs.map(([name])=>[name,decorCategoryLabels[name]??name])]){
  const option=make('option',name);option.value=value;picker.append(option);
 }
 doc.head.append(make('style',`
 #nw-add-menu:has(.decor-body){width:min(340px,calc(100vw - 20px))}
 #nw-decor-search,#nw-decor-category{display:block;box-sizing:border-box;width:calc(100% - 28px);margin:12px 14px 0;padding:8px 10px;font:14px system-ui;border:1px solid #afc6bb;color:#183936;background:white;border-radius:8px}
 #nw-decor-category{margin:0 14px 10px;font-weight:600}
 #nw-add-menu .decor-body{max-height:clamp(130px,calc(100dvh - 300px),415px);overflow:auto;scrollbar-width:thin;padding:2px 0;overscroll-behavior:contain}
 #nw-add-menu .decor-grid.home{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #nw-add-menu:has(.decor-grid.home){width:min(428px,calc(100vw - 20px))}
 #nw-add-menu .decor-grid.home button{position:relative;padding:7px 3px 6px;gap:2px;align-content:center;grid-template-columns:minmax(0,1fr)}
 #nw-add-menu .decor-grid.home canvas{height:clamp(33px,6.5vh,48px)}
 #nw-add-menu .decor-grid.home span{display:grid;align-content:center;min-height:30px;text-wrap:balance;overflow-wrap:anywhere}
 #nw-add-menu .decor-grid.home button::after{content:attr(data-count);position:absolute;right:4px;top:4px;min-width:16px;padding:1px 2px;border-radius:8px;background:#e0ebdf;color:#34564c;font:600 10px/14px system-ui}
 @media(max-width:350px){#nw-add-menu .decor-grid.home{grid-template-columns:repeat(2,minmax(0,1fr))}}
 #nw-add-menu .decor-tile{display:flex;position:relative;flex-direction:column;min-width:0;border-radius:10px;background:#f3f6ee;border:1px solid #d2dfd5;overflow:hidden}
 #nw-add-menu .decor-tile:focus-within,#nw-add-menu .decor-tile:hover{border-color:#16816a}
 #nw-add-menu .decor-tile button{border:0;background:transparent;border-radius:0}
 #nw-add-menu .decor-tile button:focus-visible{outline-offset:-3px}
 #nw-add-menu .decor-tile button:hover{background:#dfefe4}
 #nw-add-menu .decor-tile .decor-use{padding:13px 3px 9px;flex:1;align-content:center}
 #nw-add-menu .decor-tile .decor-star{position:absolute;right:2px;top:2px;display:grid;place-items:center;padding:0;width:28px;height:28px;border-radius:8px;background:#f6f8f0e8;color:#36534d;font:21px/1 system-ui}
 #nw-add-menu .decor-star[aria-pressed=true]{color:#af6b04;background:#fff0c8}
 #nw-add-menu .decor-tile .decor-variants{padding:6px;border-top:1px solid #d2dfd5;color:#146a55;font-size:11px}
 #nw-add-menu .decor-grid .chosen{background:#d8f1e2;border-color:#158166;box-shadow:inset 0 0 0 1px #158166}
 #nw-add-menu .decor-grid .decor-empty{grid-column:1/-1;color:#47645c;font:14px/1.55 system-ui;padding:15px 4px}
 #nw-add-menu .decor-controls label{display:flex;align-items:center;gap:8px;font:600 13px system-ui;margin:12px 15px;color:#21453d}
 #nw-add-menu .decor-controls input{width:17px;height:17px;accent-color:#146a55}
 #nw-add-menu .decor-controls button{display:block;width:calc(100% - 28px);border:0;border-radius:9px;margin:10px 14px 0;background:#146a55;color:white;padding:10px;cursor:pointer;font:600 14px system-ui}
 #nw-add-menu .decor-tabs button{white-space:nowrap}
 #nw-add-menu .decor-body + .decor-controls + p{min-height:17px}
 `));
 body.append(grid);
 let mode=0,detail=null,choice=1,baseline='',previousScroll=0;
 function rootMenu(){panel.replaceChildren(...rootNodes);hint.textContent=help;panel.scrollTop=0;}
 function describe(b,tip){
  b.setAttribute('aria-description',tip);
  b.onpointerenter=b.onfocus=()=>{hint.textContent=tip;};
  b.onpointerleave=b.onblur=()=>{hint.textContent=baseline;};
  return b;
 }
 function picture(kind,style=1){
  const key=kind+style;
  if(!thumbs.has(key))thumbs.set(key,decorThumb(doc,kind,style));
  return thumbs.get(key);
 }
 function place(item,style,draw=false){
  panel.close();if(ready())launch('decor:'+item.kind,style,draw);
 }
 function category(value){
  state.category=value||null;save();mode=0;detail=null;search.value='';renderLibrary();
 }
 function showStyles(item){
  previousScroll=body.scrollTop;detail=item;choice=state.choices[item.kind];renderLibrary();
 }
 function tile(item){
  const {name,kind,tip}=item,box=make('div');box.className='decor-tile';
  const index=state.choices[kind]??1;
  const linear=linearDecor.has(kind);
  const use=describe(button('',()=>place(item,index,linear)),linear?'Click to add points. Double-click to finish.':tip);
  use.className='decor-use';use.id='nw-decor-'+kind;
  use.append(picture(kind,index<0?1:index),make('span',cargoLine(kind)?'Draw '+name.toLowerCase()+' row':kind==='bollard'?'Draw bollard row':kind==='lantern'?'Draw lantern row':linear?'Draw '+name.toLowerCase():name));
  const favorite=state.favorites.includes(kind);
  const star=button(favorite?'★':'☆',()=>{
   state.favorites=favorite?state.favorites.filter(k=>k!==kind):[...state.favorites,kind];save();
   const scroll=body.scrollTop;renderLibrary();body.scrollTop=scroll;
   (doc.getElementById('nw-star-'+kind)??tabs[mode]).focus({preventScroll:true});
  });
  star.id='nw-star-'+kind;star.className='decor-star';
  star.setAttribute('aria-pressed',String(favorite));star.setAttribute('aria-label','Favorite '+name);
  star.title=favorite?'Remove from favorites':'Add to favorites';
  box.append(use,star);
  if(linear&&(wildLine(kind)||fortWall(kind)||cargoLine(kind)||farmLine(kind)||kind==='lantern'||kind==='bollard'||kind==='bunting'||!decorStyles[kind]||blooms.includes(kind))){
   const preset=describe(button(cargoLine(kind)?'Place one '+name.toLowerCase():kind==='bollard'?'Place one bollard':kind==='lantern'?'Place one lantern':blooms.includes(kind)?'Place one clump':'Place one section',()=>place(item,index)),kind==='lantern'?'Place a single street lantern.':'Place a short, ready-made section.');
   preset.className='decor-variants';box.append(preset);
  }
  if(decorStyles[kind]){
   const styles=button((index<0?'Random':decorStyles[kind][index])+' · Styles ›',()=>showStyles(item));
   styles.className='decor-variants';styles.setAttribute('aria-label',name+' styles');
   box.append(styles);
  }
  grid.append(box);
 }
 function showOptions(){
  const {kind,name}=detail,options=decorStyles[kind],random=make('input'),row=make('label');
  random.type='checkbox';random.checked=choice===-1;
  let manual=choice<0?1:choice;
  const selectStyle=()=>{
   choice=random.checked?-1:manual;
   Array.from(grid.childNodes).forEach((b,i)=>{
    b.className=i===choice?'chosen':'';b.setAttribute('aria-pressed',String(i===choice));
   });
   hint.textContent=baseline=random.checked?'Each repeat placement uses a different style.':'Choose a style, then place it on the map.';
  };
  options.forEach((label,i)=>{
   const b=button('',()=>{manual=i;random.checked=false;selectStyle();});
   b.append(picture(kind,i),make('span',label));grid.append(b);
  });
  random.onchange=selectStyle;row.append(random,make('span','Random variation'));
  controls.append(row,button(kind==='lantern'?'Place one lantern':'Place '+name.toLowerCase(),()=>{state.choices[kind]=choice;save();place(detail,choice);}));
  if(cargoLine(kind))controls.append(button('Draw '+name.toLowerCase()+' row',()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));
  if(wildLine(kind)||fortWall(kind)||farmLine(kind))controls.append(button('Draw '+dailyDefs[kind][0].toLowerCase(),()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));
  if(kind==='bunting'||kind==='bollard')controls.append(button(kind==='bunting'?'Draw bunting':'Draw bollard row',()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));
  if(kind==='lantern')controls.append(button('Draw lantern row',()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));
  selectStyle();
 }
 function renderLibrary(){
  const query=search.value.trim().toLowerCase(),home=!detail&&!query&&!mode&&!state.category;
  const list=mode===1?state.favorites:state.recent;
  headingText.textContent=detail?detail.name:'Decorations';
  back.setAttribute('aria-label',detail?'Back to decorations':mode||query||state.category?'Back to categories':'Back to Add to map');
  grid.replaceChildren();grid.className=home?'decor-grid home':'decor-grid';
  controls.replaceChildren();
  tabs.forEach((t,i)=>{t.tabIndex=i===mode?0:-1;t.setAttribute('aria-selected',String(i===mode));});
  grid.setAttribute('aria-labelledby',tabs[mode].id);
  if(!detail&&!query&&!mode&&state.category){picker.value=state.category;panel.replaceChildren(heading,search,nav,picker,body,controls,hint);}
  else if(detail)panel.replaceChildren(heading,body,controls,hint);
  else if(search.parentNode!==panel||picker.parentNode===panel)panel.replaceChildren(heading,search,nav,body,controls,hint);
  if(detail)showOptions();
  else if(home){
   baseline='Choose a category or search all '+catalog.length+' decorations.';
   for(const [categoryName,items] of decorTabs){
    const b=button('',()=>category(categoryName));
    b.dataset.count=String(items.length);
    b.setAttribute('aria-label',decorCategoryLabels[categoryName]);
    b.append(picture(items[0][0]),make('span',decorCategoryLabels[categoryName]));
    grid.append(describe(b,items.length+' items. '+decorCategoryHelp[categoryName]));
   }
  }else{
   const rows=query?catalog.filter(({name,category,kind,tip})=>{
    const related={Trees:'plants',Gardens:'plants',Wild:'nature',Home:'everyday furniture',Fences:'walls',Camps:'military',Faith:'religion'}[category];
    const terms=[name,category,decorCategoryLabels[category],related,decorAliases[kind],tip,...(decorStyles[kind]??[])].join(' ').toLowerCase();
    return query.split(/\s+/).every(word=>terms.split(' ').some(token=>token.startsWith(word)));
   }):mode?list.map(k=>catalog.find(i=>i.kind===k)):catalog.filter(i=>i.category===state.category);
   rows.forEach(tile);
   if(!rows.length){
    const empty=make('div',query?'No matches. Try “tree”, “wall” or “cart”.':mode===1?'Star a decoration to keep it here.':'Your last 12 placed decorations will appear here.');
    empty.className='decor-empty';grid.append(empty);
   }
   baseline=query?rows.length+' results across all categories.':'Choose an item to place it. Star it to save it.';
  }
  hint.textContent=baseline;body.scrollTop=0;panel.scrollTop=0;position();
 }
 ['Browse','★ Favorites','◷ Recent'].forEach((name,i)=>{
  const t=button(name,()=>{mode=i;search.value='';renderLibrary();tabs[i].focus();});
  t.setAttribute('role','tab');t.id='nw-decor-tab-'+i;t.setAttribute('aria-controls',grid.id);
  t.onkeydown=e=>{
   const to={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
   if(typeof to==='number'){e.preventDefault();tabs[to].onclick();}
  };
  nav.append(t);tabs.push(t);
 });
 picker.onchange=()=>category(picker.value);
 search.oninput=()=>{mode=0;renderLibrary();search.focus({preventScroll:true});};
 search.onkeydown=e=>{
  if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';search.oninput();}
  if(e.key==='Enter'){e.preventDefault();grid.querySelector('.decor-use')?.click();}
 };
 describe(openDecor,'Browse '+catalog.length+' decorations in '+decorTabs.length+' categories or search by name.');
 openDecor.onblur=openDecor.onpointerleave=()=>{hint.textContent=help;};
 openDecor.onclick=()=>{detail=null;mode=0;search.value='';renderLibrary();tabs[0].focus();};
 back.onclick=()=>{
  if(detail){detail=null;renderLibrary();body.scrollTop=previousScroll;}
  else if(mode||search.value){mode=0;search.value='';renderLibrary();}
  else if(state.category)category('');
  else{rootMenu();position();openDecor.focus();}
 };
 done.onclick=()=>panel.close();

 function position(){
  if(!panel.open)return;
  const r=trigger.getBoundingClientRect();
  panel.style.left=Math.max(10,Math.min(r.right+20,win.innerWidth-panel.offsetWidth-10))+'px';
  panel.style.top=Math.max(10,Math.min(r.top,win.innerHeight-panel.offsetHeight-10))+'px';
 }
 trigger.onclick=()=>{
  if(!ready())return;
  rootMenu();panel.showModal();trigger.setAttribute('aria-expanded','true');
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
