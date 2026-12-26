// In-memory shell for the actual editor-local point and hover functions.
// Isolate the selection tool from unrelated DOM, painting and handle tools.
// The host, view, layer filters, hit geometry and hover decisions stay live.
function selectionPanel(host){
 const fields={'nw-kind':{value:'auto'},'nw-origin-filter':{value:'all'},
  'nw-hover':{get firstChild(){return !!this.textContent},textContent:''},'nw-frontage-pick':{checked:false}};
 const el=id=>fields[id],dimensions=()=>({width:800,height:600});
 const hiddenLayers=new Set(),layers={excluded:hiddenLayers};
 const workbench={active:()=>'select',fullControls:false};
 const navigatorUI={inMotion:false},mapFrames={pending:()=>false};
 const guidesVisible=()=>false,vertexMode=()=>'off',edgePlus=()=>null;
 const landDraft=null,roadDraft=null,stampDraft=null,insertionDraft=null,weldPick=null;
 const selectedIds=[],canvas={style:{}},halo={hidden:true},editorPreferences={keys:{cycle:'Tab'}};
 const hidePlus=()=>{},hideCursorTip=()=>{};
 const callbacks=new Map();
 let token=0,paints=0;
 const win={requestAnimationFrame(fn){callbacks.set(++token,fn);return token},cancelAnimationFrame(id){callbacks.delete(id)}};
 function paintFeedback(){paints++}
 let camera={x:0,y:0,zoom:1},pickView=null,pickIds=null,review=null,visibleSigns=[];
 let filterCache=null,layerCache=null,moveKey=false,gesture=null;
 let hoverId=null,hoverCount=0,handleHint=null,hoverPoint=null,hoverFrame=null;
 /* editor actions */
 return {
  configure(options){
   camera=options.camera??camera;
   review=options.review??null;
   visibleSigns=options.signs??[];
   moveKey=options.move??false;
   el('nw-kind').value=options.kind??'auto';
   el('nw-origin-filter').value=options.origin??'all';
  },
  screen:point=>nwWorldToScreen(point,camera,800,600),
  hits:point=>selectionHits(point),queue:point=>queueHover(point),
  clear:()=>clearHover(),
  flush(){
   const jobs=[...callbacks.values()];callbacks.clear();
   for(const callback of jobs)callback();
   return this.state();
  },
  state(){return {id:hoverId,count:hoverCount,paints,pending:callbacks.size,hint:el('nw-hover').textContent}}
 };
}
