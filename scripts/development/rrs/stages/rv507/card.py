"""RV5-07. Keep the compact popup synchronous while reducing layout and placement work."""
def apply(src):
    def swap(before,after):
        nonlocal src
        if src.count(before)!=1:
            raise ValueError("Expected a single RV5-07 card site for "+repr(before[:92]))
        src=src.replace(before,after)

    # A normal pick resets scroll only once after reading final popup dimensions.
    # Programmatic selection, the full inspector and the detail controls retain
    # their independent resets.
    swap("if(!expanded&&tools.current()==='select'&&!aside.contains(doc.activeElement))aside.scrollTop=0;",
         "if(!expanded&&tools.current()==='select'&&!aside.contains(doc.activeElement)&&!card?.preparingPick())aside.scrollTop=0;")
    swap(" function detailed(open){\n  details=open;aside.classList.toggle('ri-detail',open);\n  box.hidden=open;aside.scrollTop=0;",
         " function detailed(open,scroll=true){\n  details=open;aside.classList.toggle('ri-detail',open);\n  box.hidden=open;if(scroll)aside.scrollTop=0;")
    swap(" function reset(){leaveCharacter();expand(false);detailed(false);}"," function reset(){leaveCharacter();expand(false);detailed(false,false);}")
    swap("  place,\n  dismiss:()=>mode==='object'", "  place,preparingPick:selectionCard.preparingPick,\n  dismiss:()=>mode==='object'")
    swap("  expandRoad(false);widthNote();aside.scrollTop=0;place();",
         "  expandRoad(false);widthNote();place(true);")
    swap(" function place(){\n  if(!mode)return;", " function place(resetScroll=false){\n  if(!mode)return;")
    # A building reads roof settings and label directly. No summary value
    # participates in that popup, so do not walk the survey geometry.
    swap("=group?{}:api.summary();", "=group||kind==='building'?{}:api.summary();")
    swap("    syncWidth();show('object',point);","    if(!road.hidden)syncWidth();show('object',point);")
    # Preserve the selection-mask math and first-fit tie order. Reuse only
    # bounded scratch storage. The fill and line widths use CSS pixels.
    swap(""" function automatic(box,floor,width,height){
  const step=Math.max(5,Math.ceil(Math.max(box.width,floor)/400));
  const layer=doc.createElement('canvas');
  const cols=layer.width=Math.ceil(box.width/step),rows=layer.height=Math.ceil(floor/step);
  const mask=layer.getContext('2d',{willReadFrequently:true});
  mask.scale(1/step,1/step);selectionMask(mask);
  const reserved=[...doc.querySelectorAll('#nw-add,.ri-camera,#nw-overview:not([hidden])')].map(el=>{
   const r=el.getBoundingClientRect();
   return {x:r.left-box.left-6,y:r.top-box.top-6,right:r.right-box.left+6,bottom:r.bottom-box.top+6};
  });
  const pixels=mask.getImageData(0,0,cols,rows).data,stride=cols+1;
  const sum=new Uint32Array(stride*(rows+1));""",
         """ let maskLayer=null,maskSum=null,lastPlacement=null;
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
  const sum=maskSum;""")
    swap("   const header=0.2*(y+48-anchor.y)**2;\n   for(let i=left;",
         "   const header=0.2*(y+48-anchor.y)**2;\n   if((dy*dy+header)/norm>=score)continue;\n   for(let i=left;")
    # Placement is also called by ResizeObserver. Reuse an exact fit only
    # while the projection, selection, bounds, anchor and controls match.
    swap(" const selectionCard={preparingPick:()=>preparingPick,duplicateTerrain:id=>{",
         """ const selectionCard={preparingPick:()=>preparingPick,
  placementPose:()=>[host.view(),selectedIds,camera?.x,camera?.y,camera?.zoom],
  duplicateTerrain:id=>{""")
    swap("""  aside.style.setProperty('--card-height',limit+'px');
  const width=aside.offsetWidth,height=aside.offsetHeight;
  let x=box.width-width-14,y=14;
  if(manual)({x,y}=manual);
  else if(anchor&&floor>0&&box.width>0)({x,y}=automatic(box,floor,width,height));
  else if(mode!=='tools'){x=14;y=62;}
  const overview=by('overview');
  if(!manual&&overview&&!overview.hidden){
   const r=overview.getBoundingClientRect();""",
         """  if(aside.style.getPropertyValue('--card-height')!==limit+'px')aside.style.setProperty('--card-height',limit+'px');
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
   const r=overviewRect;""")
    swap("  aside.style.left=px(x,box.width-width-8);aside.style.top=px(y,floor-height-8);",
         """  const left=px(x,box.width-width-8),upper=px(y,floor-height-8);
  if(aside.style.left!==left)aside.style.left=left;
  if(aside.style.top!==upper)aside.style.top=upper;""")
    swap("  selectionCard.cancel();roadWidth.cancel();mode='';anchor=manual=drag=null;",
         "  selectionCard.cancel();roadWidth.cancel();mode='';anchor=manual=drag=lastPlacement=null;")
    # Avoid mutation notifications for hidden controls that have not changed.
    swap("   if(commandSet)for(const id of toolIds){const b=get('nw-tool-'+id),a=commandSet.describe(id);b.disabled=!a.enabled;b.title=a.reason||a.label;}",
         """   if(commandSet)for(const id of toolIds){
    const b=get('nw-tool-'+id),a=commandSet.describe(id),title=a.reason||a.label;
    if(b.disabled===a.enabled)b.disabled=!a.enabled;
    if(b.title!==title)b.title=title;
   }""")
    swap("   if(commandSet){const a=commandSet.describe('api-playground');apiButton.disabled=!a.enabled;apiButton.title=a.reason||a.label;}",
         """   if(commandSet){
    const a=commandSet.describe('api-playground'),title=a.reason||a.label;
    if(apiButton.disabled===a.enabled)apiButton.disabled=!a.enabled;
    if(apiButton.title!==title)apiButton.title=title;
   }""")
    swap("||'Q';hint.textContent=tools.current()==='road-create'?", "||'Q';const nextHint=tools.current()==='road-create'?")
    swap("+' edits vertices';\n }\n function panel(open){", "+' edits vertices';\n  if(hint.textContent!==nextHint)hint.textContent=nextHint;\n }\n function panel(open){")
    return src
