// ground · meadow
import {
  NW_PALETTE_RENDER_INDEX, nwBoundPaletteMaterial, nwDrawPaintStroke, nwDrawPaletteMaterial, nwPaintPaletteMaterial,
  nwPaintViewportBuffer, nwWildColors,
} from "mappo:native";
import {
  nwWoodFloor,
} from "../forest/floor.js";

export function nwDefaultMeadow(palette,layer,op){
 const b=op.binding;
 if(layer.key!=='wild'||op.mode!=='paint'||!/^plot\d+$/.test(op.key)||
    b?.libraryKey!=='wild'||b.slot!=='ground.fill'||!['meadow','scree'].includes(b.recipeKey))return false;
 const polys=op.shape.polygons;
 if(polys?.length!==1||polys[0].holes.length||polys[0].outer.length!==14)return false;
 const library=palette.libraries.find(l=>l.key==='wild');
 if(library?.pack.lineage!=='5d24512d84a04b309f29d3e6856837aa')return false;
 const recipe=nwBoundPaletteMaterial(palette,b)?.recipe;
 return recipe?.opacity===.74&&recipe.material.kind==='solid'&&recipe.material.color===nwWildColors[b.recipeKey];
}

export function nwPaletteRenderIndex(palette){
 if(!palette)return null;
 let index=NW_PALETTE_RENDER_INDEX.get(palette);
 if(index)return index;
 const indexed=bindings=>new Map(bindings.map(binding=>[binding.slot,nwBoundPaletteMaterial(palette,binding)]));
 const city=indexed(palette.city),regions=new Map(),objects=new Map(palette.objects.map(row=>[row.targetId,indexed(row.bindings)]));
 for(const row of palette.regions)for(const [slot,style] of indexed(row.bindings)){
  if(!regions.has(slot))regions.set(slot,[]);
  regions.get(slot).push({id:row.regionId,style});
 }
 const paint=palette.paintLayers.map(layer=>({
  erases:layer.operations.some(operation=>operation.mode==='erase'),
  operations:layer.operations.filter(op=>!nwDefaultMeadow(palette,layer,op)).map(operation=>({
   shape:operation.shape,erase:operation.mode==='erase',style:nwBoundPaletteMaterial(palette,operation.binding)
  }))
 }));
 index={city,regions,objects,paint};
 NW_PALETTE_RENDER_INDEX.set(palette,index);
 return index;
}

export function nwDrawPaintLayers(ctx,layers,xy,origin,zoom,width,height,woods=null,coverage=0){
 function render(target,layer){
  for(const {shape,erase,style} of layer.operations){
   const plot=woods?.plots.get(shape);
   if(plot){
    nwWoodFloor(target,plot,xy,zoom,width,height,coverage);
    continue;
   }
   target.save();
   try{
    if(erase){
     target.globalCompositeOperation='destination-out';
     nwDrawPaintStroke(target,shape.points,shape.radius,xy,zoom,'#000');
    }else if(shape.kind==='stroke'){
     nwPaintPaletteMaterial(target,style,origin,zoom,color=>nwDrawPaintStroke(target,shape.points,shape.radius,xy,zoom,color));
    }else{
     target.beginPath();
     for(const polygon of shape.polygons)for(const ring of [polygon.outer,...polygon.holes]){
      const first=xy(ring[0]);target.moveTo(first.x,first.y);
      for(let i=1;i<ring.length;i++){const point=xy(ring[i]);target.lineTo(point.x,point.y);}
      target.closePath();
     }
     target.clip('evenodd');
     nwDrawPaletteMaterial(target,style,0,0,width,height,origin,zoom);
    }
   }finally{target.restore();}
  }
 }
 for(const layer of layers){
  if(!layer.erases){render(ctx,layer);continue;}
  const buffer=nwPaintViewportBuffer(ctx),target=buffer.getContext('2d');
  target.resetTransform();target.clearRect(0,0,buffer.width,buffer.height);
  target.setTransform(ctx.getTransform());
  render(target,layer);
  ctx.save();
  try{ctx.resetTransform();ctx.drawImage(buffer,0,0);}finally{ctx.restore();}
 }
}
