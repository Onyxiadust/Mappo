"""RV5-05. Keep object cards synchronous while avoiding duplicate layout work."""


def apply(src: str) -> str:
    def swap(before, after):
        nonlocal src
        if src.count(before) != 1:
            raise ValueError("Expected one card patch site for " + repr(before[:90]))
        src = src.replace(before, after)

    # inspectSelection synchronously updates the workbench. A pick will open
    # the card at the new click immediately afterwards, even on shift-click.
    swap(""" let overlapChoice=null;
 function selectAt(point,cycle=false,toggle=false){""", """ let overlapChoice=null;
 // A map pick supplies a fresh anchor after inspection. During that inspection
 // keep updating the controls, but don't open the card at the previous click.
 let preparingPick=false;
 function preparePick(select){
  const was=preparingPick;preparingPick=true;
  try{select();}finally{preparingPick=was;}
 }
 function selectAt(point,cycle=false,toggle=false){""")
    swap("""  if(toggle)inspectSelection(nwSelectionIds(selectedIds,[id],'toggle'));
  else if(id!==selectedId||selectedIds.length>1||!review&&!cycle)inspect(id);""", """  preparePick(()=>{
   if(toggle)inspectSelection(nwSelectionIds(selectedIds,[id],'toggle'));
   else if(id!==selectedId||selectedIds.length>1||!review&&!cycle)inspect(id);
  });""")
    swap("""  if(hits.length){inspectSelection(nwSelectionIds(selectedIds,hits.map(h=>h.id),'add'));workbench.pick(g.end);}""",
         """  if(hits.length){preparePick(()=>inspectSelection(nwSelectionIds(selectedIds,hits.map(h=>h.id),'add')));workbench.pick(g.end);}""")
    swap(" const selectionCard={duplicateTerrain:id=>{",
         " const selectionCard={preparingPick:()=>preparingPick,duplicateTerrain:id=>{")
    swap("    else if(count&&tool==='select'&&mode==='object')show('object',anchor);",
         "    else if(count&&tool==='select'&&mode==='object'&&!selectionCard.preparingPick())show('object',anchor);")

    # Keep the original scan order, alpha integral, penalties and tie breaks.
    # The reserved controls can only make a trial worse. Test them only if it
    # might win, instead of allocating a predicate for every grid position.
    swap("""  for(let j=top;j<=rows-h-top;j++)for(let i=left;i<=cols-w-left;i++){
   const start=j*stride+i,end=start+h*stride;
   const overlap=sum[end+w]-sum[end]-sum[start+w]+sum[start];
   const x=i*step,y=j*step;
   const dx=Math.max(x-anchor.x,anchor.x-x-width,0),dy=Math.max(y-anchor.y,anchor.y-y-height,0);
   // Protect the click even on a full-screen selection. Prefer a nearby header on ties.
   const blocked=reserved.some(r=>x<r.right&&x+width>r.x&&y<r.bottom&&y+height>r.y);
   const cost=(blocked?1e8:0)+(dx<36&&dy<36?1e9:0)+overlap+
    (dx*dx+dy*dy+0.05*(x+width/2-anchor.x)**2+0.2*(y+48-anchor.y)**2)/(box.width**2+box.height**2);
   if(cost<score){best={x,y};score=cost;}
  }""", """  const norm=box.width**2+box.height**2;
  for(let j=top;j<=rows-h-top;j++){
   const y=j*step,dy=Math.max(y-anchor.y,anchor.y-y-height,0);
   const header=0.2*(y+48-anchor.y)**2;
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
  }""")
    return src
