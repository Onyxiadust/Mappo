// terrace style · preview-renderer.js
import {
  nwEmptyCanvas, nwRenderBuffer,
} from "mappo:native";

export function terraceTile(style,doc){
 const cache=terraceTile.tiles??=new Map();
 if(cache.has(style))return cache.get(style);
 const size=384,tile=nwRenderBuffer(doc);
 tile.width=tile.height=size;
 const c=tile.getContext('2d'),image=c.createImageData(size,size),pixels=image.data;
 let seed=249071;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const mix=(a,b,t)=>a+(b-a)*t;
 function field(n){
  const grid=Float32Array.from({length:n*n},()=>rand()*2-1);
  return (x,y)=>{
   const u=x*n/size,v=y*n/size,i=Math.floor(u),j=Math.floor(v);
   const left=i%n,right=(i+1)%n,top=j%n*n,bottom=(j+1)%n*n;
   const a=u-i,b=v-j,s=a*a*(3-2*a);
   return mix(mix(grid[top+left],grid[top+right],s),mix(grid[bottom+left],grid[bottom+right],s),b*b*(3-2*b));
  };
 }
 const broad=field(6),small=field(18),fine=field(80);
 const stone=style==='sandstone',grass=style==='highlands',valley=style==='valley';
 for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++){
  const a=broad(x,y),b=small(x,y),d=fine(x,y),grain=(rand()+rand()-1);
  let r=199,g=157,blue=99,l=grain*36+d*6+b*3+a*3;
  if(stone){
   const phase=y*2*Math.PI*8/size+a*2.4+b*.55+d*.13;
   const vein=Math.pow((1+Math.cos(phase))*.5,10);
   r=180;g=137;blue=107;
   l=grain*15+a*9+b*5+d*3+Math.sin(phase)*4+vein*(13+10*b);
  }else if(valley){
   // Patchy grass over warm soil. Use the same world scale and grain
   // as the surrounding terraces without adding a saved texture choice.
   const cover=Math.max(0,Math.min(1,.53+a*.87+b*.43+d*.17));
   r=206-cover*70;g=178-cover*25;blue=118-cover*26;
   l=grain*24+d*8+b*6;
  }else if(grass){
   const cover=Math.max(0,Math.min(1,.46+a*.93+b*.42+d*.24+grain*.16));
   r=193-cover*47;g=153-cover*20;blue=89-cover*10;
   l=grain*25+d*7+b*6;
  }
  pixels[k++]=r+l;pixels[k++]=g+l;pixels[k++]=blue+l*.83;pixels[k++]=255;
 }
 c.putImageData(image,0,0);
 if(grass){
  for(let i=0;i<650;i++){
   const x=rand()*size,y=rand()*size;
   c.strokeStyle=rand()<.6?'#49482655':'#eed79a55';
   c.beginPath();c.moveTo(x-1,y-1);c.lineTo(x,y);c.lineTo(x+.6,y-2);c.stroke();
  }
 }
 cache.set(style,tile);return tile;
}

export const terraceChoices=[
 ['gold','Weathered Gold','Muted ochre with fine sandy grain'],
 ['sandstone','Sandstone','Warm stone with pale mineral streaks'],
 ['highlands','Dry Highlands','Patches of olive grass and dry earth']
];

export const defaultMountain=Object.freeze({texture:'gold',weathering:30});

export const terraceBase={gold:'#c79d63',sandstone:'#b68b6d',highlands:'#ac9055'};

export const mountainViews=new WeakMap();

export function mountainView(scene,physical,appearance,draft){
 if(physical||!scene.appearance&&!draft)return null;
 if(appearance)return appearance;
 if(!mountainViews.has(scene)){
  const es=new Map(scene.entities.filter(e=>e.kind==='terrainBand').map(e=>[e.id,e]));
  const objects=new Map((scene.appearance?.objects??[]).filter(o=>o.settings.mountain).map(o=>[o.targetId,o.settings]));
  mountainViews.set(scene,{es,objects});
 }
 return mountainViews.get(scene);
}

export function mountainRoot(es,id){
 let e=es.get(id);
 if(e?.kind!=='terrainBand'||e.payload.deltaMm<=0)return null;
 while(e.payload.parentId!=null){
  e=es.get(e.payload.parentId);
  if(e?.kind!=='terrainBand'||e.payload.deltaMm<=0)return null;
 }
 return e.id;
}

export function mountainFor(view,id){
 const {canvas,project}=view.document;
 const es=new Map(project.world.entities.filter(e=>e.kind==='terrainBand').map(e=>[e.id,e]));
 const root=mountainRoot(es,id);
 if(!root)return null;
 return {root,...(canvas?.objects.find(o=>o.targetId===root)?.settings.mountain??defaultMountain)};
}

export function mountainCanvas(view,id,value){
 const root=mountainFor(view,id)?.root;
 if(!root)throw Error('Select a mountain first.');
 const canvas=view.document.canvas??nwEmptyCanvas();
 const objects=canvas.objects.filter(o=>o.targetId!==root);
 if(value.texture!==defaultMountain.texture||value.weathering!==defaultMountain.weathering)
  objects.push({targetId:root,settings:{mountain:{texture:value.texture,weathering:value.weathering}}});
 return {...canvas,objects};
}

export function goldDepth(percent=100){return .62+.38*percent/100}
