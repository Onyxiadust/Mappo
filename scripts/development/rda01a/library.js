 const {state,save}=decorBook(doc),catalog=decorTabs.flatMap(([category,items])=>items.map(([kind,name,tip])=>({kind,name,tip,category})));
 const search=make('input'),picker=make('select'),body=make('div'),controls=make('div'),headingText=heading.childNodes[1];
 const button=(name,action)=>{const b=make('button',name);b.type='button';b.onclick=action;return b;};
 search.type='search';search.placeholder='Search decorations';search.setAttribute('aria-label',search.placeholder);
 search.id='nw-decor-search';search.autocomplete='off';
 picker.id='nw-decor-category';picker.setAttribute('aria-label','Category');
 body.className='decor-body';controls.className='decor-controls';
 for(const [value,name] of [['','All categories'],...decorTabs.map(([name])=>[name,name==='Plants'?'Plants & gardens':name==='Fences'?'Fences & walls':name])]){
  const option=make('option',name);option.value=value;picker.append(option);
 }
 doc.head.append(make('style',`
 #nw-add-menu:has(.decor-body){width:min(340px,calc(100vw - 20px))}
 #nw-decor-search,#nw-decor-category{display:block;box-sizing:border-box;width:calc(100% - 28px);margin:12px 14px 0;padding:8px 10px;font:14px system-ui;border:1px solid #afc6bb;color:#183936;background:white;border-radius:8px}
 #nw-decor-category{margin:0 14px 10px;font-weight:600}
 #nw-add-menu .decor-body{max-height:clamp(130px,calc(100dvh - 300px),415px);overflow:auto;scrollbar-width:thin;padding:2px 0;overscroll-behavior:contain}
 #nw-add-menu .decor-grid.home{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #nw-add-menu .decor-grid.home canvas{height:55px}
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
 function place(item,style){
  panel.close();if(ready())launch('decor:'+item.kind,style);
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
  const use=describe(button('',()=>place(item,index)),tip);
  use.className='decor-use';use.id='nw-decor-'+kind;
  use.append(picture(kind,index<0?1:index),make('span',name));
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
  controls.append(row,button('Place '+name.toLowerCase(),()=>{state.choices[kind]=choice;save();place(detail,choice);}));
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
   baseline='Choose a category or search all decorations.';
   for(const [categoryName,items] of decorTabs){
    const b=button('',()=>category(categoryName));
    b.append(picture(items[0][0]),make('span',categoryName));
    grid.append(describe(b,items.map(e=>e[1]).join(' · ')));
   }
  }else{
   const rows=query?catalog.filter(({name,category,kind,tip})=>{
    const terms=[name,category,decorAliases[kind],tip,...(decorStyles[kind]??[])].join(' ').toLowerCase();
    return query.split(/\s+/).every(word=>terms.includes(word));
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
 describe(openDecor,'Place plants, fences and everyday objects.');
 openDecor.onblur=openDecor.onpointerleave=()=>{hint.textContent=help;};
 openDecor.onclick=()=>{detail=null;mode=0;search.value='';renderLibrary();tabs[0].focus();};
 back.onclick=()=>{
  if(detail){detail=null;renderLibrary();body.scrollTop=previousScroll;}
  else if(mode||search.value){mode=0;search.value='';renderLibrary();}
  else if(state.category)category('');
  else{rootMenu();position();openDecor.focus();}
 };
 done.onclick=()=>panel.close();
