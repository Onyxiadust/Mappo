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
 let lastTab=0;
 function rootMenu(){
  panel.replaceChildren(...rootNodes);hint.textContent=help;panel.scrollTop=0;
 }
 function tabAt(index){
  lastTab=index;grid.replaceChildren();
  tabs.forEach((t,i)=>{t.tabIndex=i===index?0:-1;t.setAttribute('aria-selected',String(i===index));});
  grid.setAttribute('aria-labelledby',tabs[index].id);
  hint.textContent='Choose a decoration to preview it on the map.';
  for(const [kind,name,tip] of decorTabs[index][1]){
   const b=make('button');b.type='button';b.id='nw-decor-'+kind;
   if(!thumbs.has(kind))thumbs.set(kind,decorThumb(doc,kind));
   b.append(thumbs.get(kind),make('span',name));b.setAttribute('aria-description',tip);
   b.onpointerenter=b.onfocus=()=>{hint.textContent=tip;};
   b.onpointerleave=b.onblur=()=>{hint.textContent='Choose a decoration to preview it on the map.';};
   b.onclick=()=>{panel.close();if(ready())launch('decor:'+kind);};
   grid.append(b);
  }
  panel.scrollTop=0;position();
 }
 decorTabs.forEach(([name],index)=>{
  const t=make('button',name);t.type='button';t.id='nw-decor-tab-'+index;t.setAttribute('role','tab');t.setAttribute('aria-controls',grid.id);
  t.onclick=()=>tabAt(index);
  t.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();const n=tabs.length;
   tabAt(e.key==='Home'?0:e.key==='End'?n-1:(index+(e.key==='ArrowRight'?1:-1)+n)%n);tabs[lastTab].focus();
  };
  nav.append(t);tabs.push(t);
 });
 openDecor.onpointerenter=openDecor.onfocus=()=>{hint.textContent='Place plants, fences and everyday objects.';};
 openDecor.onpointerleave=openDecor.onblur=()=>{hint.textContent=help;};
 openDecor.onclick=()=>{panel.replaceChildren(heading,nav,grid,hint);tabAt(lastTab);tabs[lastTab].focus();};
 back.onclick=()=>{rootMenu();position();openDecor.focus();};
 done.onclick=()=>panel.close();
