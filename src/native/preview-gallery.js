// Original periodic pixel materials. Generate only the requested sample.
// No access to an editor, a document, external resources or mutable randomness.
export const NW_GALLERY=[
 ['Harbor Slate','Cool slate, worn granite, tidal blue and a pebble shore.','#587792','#b1b59a','#958f83','#498599'],
 ['Sunbaked Borough','Terracotta tiles, pale limestone and dusty ochre paths.','#c2623d','#debd83','#d2ac77','#4b9594'],
 ['Pine March','Timber shakes, mossy earth and an optional empty pine grove.','#896048','#7c905c','#927953','#426b67']
];
function nwGalleryPixels(n,paint){
 const bytes=new Uint8ClampedArray(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const [hex,shade,alpha=255]=paint(x,y);
  for(let c=0;c<3;c++)bytes[4*(y*n+x)+c]=parseInt(hex.slice(1+2*c,3+2*c),16)+shade;
  bytes[4*(y*n+x)+3]=alpha;
 }
 const rgba=[];
 for(let i=0;i<bytes.length;i+=3069)rgba.push(btoa(String.fromCharCode(...bytes.subarray(i,i+3069))));
 return {format:'rgba8',width:n,height:n,rgba};
}
function nwGalleryGrain(x,y,seed){
 let h=Math.imul(x+17,374761393)^Math.imul(y+seed,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)%19-9;
}
export function nwGalleryRoof(index,color,variant){
 return nwGalleryPixels(96,(x,y)=>{
  const u=Math.min(x,95-x),v=Math.min(y,95-y),hip=variant&&v<u-12;
  const along=hip?y:x,across=hip?x:y,depth=hip?v:u;
  const row=Math.floor(depth/6),tile=(across+4*(row%2))%8;
  const grain=nwGalleryGrain(x,y,index);
  let light=(along<48?18:-24)+grain*.6+nwGalleryGrain(row,Math.floor((across+4*(row%2))/8),variant+2);
  if(depth%6===0)light-=30;
  if(depth%6===1)light+=17;
  if(index===1)light+=[-18,0,16,27,17,4,-9,-20][tile];
  else light+=tile===0?-25:tile===1?10:index===2?nwGalleryGrain(across,row,index):0;
  if((variant&&Math.abs(u-v-12)<2)||(u>=46&&(!variant||v>=34)))light=grain+(x<48?42:-12)-((x+y)%7===0?20:0);
  if(Math.min(u,v)<3)return ['#403533',grain+(Math.min(u,v)===2?35:0)];
  // Brick flue with a dark opening and a light stone cap.
  if(x>=19&&x<=30&&y>=24&&y<=37){
   const edge=Math.min(x-19,30-x,y-24,37-y);
   return [edge===0||edge>=4?'#30292a':'#bf9671',grain+(x<22||y<27?30:-15)];
  }
  return [color,light];
 });
}
export function nwGalleryTheme(index){
 const [name,description,roof,ground,road,water]=NW_GALLERY[index];
 const author='MappoStudio',license='CC0-1.0',metadata={author,description,license};
 const header=(format,requiredDomains)=>({format,formatVersion:1,requiredDomains,name,metadata:{...metadata}});
 const pack={...header('mappo-style-pack',['mappo.palette/1','mappo.imagery/1','mappo.shared-imagery/1']),lineage:['ca','cb','cc'][index].repeat(16),revision:1,recipes:[],resources:[]};
 const city=[];
 function surface(key,label,slot,color,kind,side=null){
  const size=kind==='stone'?64:32;
  const imagery=nwGalleryPixels(size,(x,y)=>{
   const g=nwGalleryGrain(x,y,index+3);
   if(kind==='stone'){
    const row=y>>3,a=(x+8*(row%2))%16,b=y%8;
    const edge=a===0||b===0||((a===15||a===1)&&(b===7||b===1));
    return [color,edge?-37+g:g+nwGalleryGrain((x+8*(row%2))>>4,row,index)+(b===1||a===1?19:b===7?-12:0)];
   }
   if(kind==='wave')return [color,g*.45+((y+Math.round(2*Math.sin(x*Math.PI/16)))%8===0?12:0)];
   if(kind==='bank')return [color,g*2+nwGalleryGrain(x>>2,y>>3,4),Math.min(255,16*Math.min(y,31-y))];
   return [color,g*.8+nwGalleryGrain(x>>2,y>>2,index+1)*.45];
  });
  pack.resources.push({key,imagery});
  pack.recipes.push({key,name:label,slot,material:{kind:'image',resourceKey:key,size:{x:4,y:side ? .5 : 4},offset:{x:0,y:0},rotationDegrees:0,anchor:slot.startsWith('road.')||slot.startsWith('path.')||side?'surface':'world'},opacity:1,edge:side?{width:.5,side}:null});
  city.push({slot,libraryKey:'local',recipeKey:key});
 }
 surface('ground','Ground','ground.fill',ground,'soil');
 surface('road','Paving','road.surface',road,index===2?'soil':'stone');
 surface('path','Footpath','path.surface',['#b6a481','#c59560','#a88b63'][index],'soil');
 surface('lake','Lake','water.lake.fill',water,'wave');
 for(const k of ['river','ocean']){
  pack.recipes.push({...structuredClone(pack.recipes[3]),key:k,name:k,slot:'water.'+k+'.fill'});
  city.push({slot:'water.'+k+'.fill',libraryKey:'local',recipeKey:k});
 }
 if(index===0)surface('shore','Pebble shore','water.shore','#c8bb9e','bank','land');
 const entries=[],resources=[],variants=[];
 for(let i=0;i<2;i++){
  const key=i?'hip':'ridge';
  resources.push({key,imagery:nwGalleryRoof(index,roof,i)});
  entries.push({key,name:name+(i?' · Hipped':' · Gable'),resourceKey:key,nativeWidthMetres:8,nativeDepthMetres:8,anchor:{u:.5,v:.5},quarterTurns:[0,1,2,3],attribution:{author,license}});
  variants.push({entryKey:key,weight:i+1});
 }
 const theme={...header('mappo-theme',['mappo.theme/1']),materials:{libraries:[{key:'local',pack}],city},
  appearance:{...header('mappo-canvas-preset',['mappo.canvas-preset/1','mappo.canvas-appearance/1']),defaults:{roof:{profile:'gabled',color:roof+'ff'},lighting:{intensity:[.65,.85,.55][index],shadows:true}}},
  artwork:{...header('mappo-artwork-pack',['mappo.artwork-pack/1','mappo.canvas-artwork/1']),entries,resources},
  matching:{rules:[{key:'roofs',name:name+' roofs',enabled:true,priority:100,seed:42+index,criteria:{shape:'rectangle',minWidthMetres:6,maxWidthMetres:10,minDepthMetres:6,maxDepthMetres:10,functionalClass:'any'},sizeTolerance:.25,variants}]}};
 if(index===2){
  theme.formatVersion=2;theme.requiredDomains=['mappo.theme/2'];
  theme.scatter={presets:[{key:'pine',preset:{...header('mappo-scatter-preset',['mappo.scatter-preset/1']),stampSlots:[],settings:nwGalleryGrove()}}]};
 }
 return theme;
}
function nwGalleryGrove(){return {"algorithm":"grid-jitter-1","seed":42,"cellMetres":8,"density":0.65,"minSpacingMetres":1,"variants":[{"key":"oak","weight":1,"appearance":{"kind":"builtin","key":"oak"},"scale":{"min":0.8,"max":1.2},"rotationDegrees":{"min":0,"max":360}},{"key":"pine","weight":5,"appearance":{"kind":"builtin","key":"pine"},"scale":{"min":0.8,"max":1.2},"rotationDegrees":{"min":0,"max":0}}],"exclusions":{"buildingClearanceMetres":1,"roadClearanceMetres":1,"pathClearanceMetres":0.5,"waterClearanceMetres":0.5,"protectedAreas":true}};}
