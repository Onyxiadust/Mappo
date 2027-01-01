// RV4-08B. One opaque ground-through-water layer per editor. The caller
// excludes drafts, manual labels, selection, motion, inspection and exports.
const nwStillBases=new WeakMap();
function nwStillBase(owner,scene,view,detailSpan,contrastOutlines){
 const {camera,width,height,dpr,mode,quality,groundDetail,waterDetail}=view;
 const pad=12,w=Math.round(width*dpr)+2*pad,h=Math.round(height*dpr)+2*pad;
 const old=nwStillBases.get(owner);
 if(w*h>3400000||w>8192||h>8192){nwStillBases.delete(owner);return null;}
 const key=[scene,camera.zoom,width,height,dpr,mode,quality,groundDetail,waterDetail,
  countryCoverage,detailSpan,contrastOutlines];
 const store=nwCliffStores.get(owner);
 // First visit, changed scene or distant pan: draw straight to the still.
 // Allocate only after a second full render in the same neighbourhood.
 if(!old||!key.every((v,i)=>v===old.key[i])||
    Math.abs(camera.x-old.camera.x)*camera.zoom*dpr>pad||
    Math.abs(camera.y-old.camera.y)*camera.zoom*dpr>pad){
  nwStillBases.set(owner,{key,camera:{...camera}});
  return null;
 }
 if(old.frame&&!old.buffer.isContextLost?.()){
  const crop=nwPreviewCrop(old,camera,width,height);
  if(crop){
   const x=Math.round(crop.x*dpr),y=Math.round(crop.y*dpr);
   if(Math.abs(x-crop.x*dpr)<1e-6&&Math.abs(y-crop.y*dpr)<1e-6&&
      x>=0&&y>=0&&x+w-2*pad<=w&&y+h-2*pad<=h){
    if(store?.active)for(const stamp of store.items.values()){
     if(stamp.used===store.frame-1)stamp.used=store.frame;
    }
    return {...old.frame,x:x/dpr,y:y/dpr};
   }
  }
 }
 nwStillBases.delete(owner);
 const canvas=old.frame?.canvas??nwRenderBuffer(owner.canvas.ownerDocument);
 if(canvas.height>h)canvas.height=h;
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 const buffer=canvas.getContext('2d');
 if(!buffer||buffer.isContextLost?.())return null;
 if(store)nwCliffStores.set(buffer,store);
 let depths;
 buffer.save();
 try{
  buffer.setTransform(dpr,0,0,dpr,0,0);
  depths=nwRenderPresentation(buffer,{scene,view:{...view,width:w/dpr,height:h/dpr}},
   {baseOnly:true,detailSpan,contrastOutlines});
 }finally{
  buffer.restore();
  nwCliffStores.delete(buffer);
 }
 const frame={canvas,x:pad/dpr,y:pad/dpr,dpr,scale:1,depths,includesWater:true};
 nwStillBases.set(owner,{key,buffer,frame,camera:{...camera},w:w/dpr,h:h/dpr,original:true});
 return frame;
}
