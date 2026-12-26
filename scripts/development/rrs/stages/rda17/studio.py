"""Keep the Studio live road editor and the editor on the same finish model."""
def install(src):
 def swap(a,b):
  nonlocal src
  assert src.count(a)==1,(a[:88],src.count(a))
  src=src.replace(a,b)
 swap('function nwRoadDefaults(r){',"""const r17StudioSurfaces={...Object.fromEntries(Object.entries(r17Names).map(([key,name])=>[key,[name,'#f8f4e9']])),
 ...Object.fromEntries(Object.entries(NW_ROAD_TONES).slice(1))};
const r17Solid=k=>k!=='auto'&&Object.hasOwn(NW_ROAD_TONES,k);
function nwRoadDefaults(r){""")
 swap("type:r.incline??'ordinary',surface:'auto'","type:r.incline??'ordinary',...r17Default")
 swap(" const {width,curve,type,surface}=settings;",""" const {width,curve,type,surface,weathering:rated=r17Default.weathering}=settings;
 const weathering=r17Solid(surface)||type==='footRamp'?r17Default.weathering:rated;""")
 swap("!Object.hasOwn(NW_ROAD_TONES,surface)","!Object.hasOwn(r17StudioSurfaces,surface)||!Number.isInteger(weathering)||weathering<0||weathering>100")
 swap(" if(surface!==previous.surface)nwRoadTone(doc,id,surface);",""" if(surface!==previous.surface&&(r17Solid(previous.surface)||r17Solid(surface)))nwRoadTone(doc,id,r17Solid(surface)?surface:'auto');
 if(surface!==previous.surface||weathering!==(previous.weathering??r17Default.weathering)){
  const canvas=r17WithFinish(doc.canvas,[id],{surface:r17Solid(surface)?'auto':surface,weathering});
  if(nwCanvasEmpty(canvas))delete doc.canvas;else doc.canvas=canvas;
 }""")
 swap("&&surface==='auto')roadSettings.delete(id)","&&surface==='auto'&&weathering===r17Default.weathering)roadSettings.delete(id)")
 swap("else roadSettings.set(id,{base,values:{width,curve,type,surface}});","else roadSettings.set(id,{base,values:{width,curve,type,surface,weathering}});")
 swap(" const result={...source,roadSettings,bytes,plan:view.plan,planning};"," const result={...source,roadSettings,bytes,plan:view.plan,planning,propertyCanvas:doc.canvas};")
 swap("  if(tones.hidden)chooseTone('auto');","  if(tones.hidden)chooseTone('auto');else roadRanges.get('weathering').wrap.hidden=false;")
 swap(" const swatches=new Map();",""" localRange('weathering','Weathering','Adds worn patches, cracks and traces of grass to the surface.',100,'road');
 const swatches=new Map();""")
 swap("  toneLabel.textContent='Surface · '+NW_ROAD_TONES[key][0];","""  toneLabel.textContent='Surface · '+r17StudioSurfaces[key][0];
  const wear=roadRanges.get('weathering');
  wear.wrap.hidden=tones.hidden||r17Solid(key);
  if(wear.wrap.hidden){wear.input.value=r17Default.weathering;wear.display()}""")
 swap("   b.setAttribute('aria-pressed',String(key===value));","""   if(!tones.hidden&&b.firstElementChild?.tagName==='CANVAS')r17Thumbnail(b.firstElementChild,value);
   b.setAttribute('aria-pressed',String(key===value));""")
 swap("of Object.entries(NW_ROAD_TONES)){","of Object.entries(r17StudioSurfaces)){")
 swap("sample.dataset.hint=key==='auto'?'Inherits the map’s default road appearance.':name+", "sample.dataset.hint=r17Hints[key]??name+")
 swap("  swatches.set(key,sample);","""  if(!r17Solid(key)){
   const tile=make(sample,'canvas');tile.setAttribute('aria-hidden','true');
   tile.style.cssText='display:block;position:static;width:100%;height:100%;pointer-events:none;border-radius:5px';
  }
  swatches.set(key,sample);""")
 swap("NW_ROAD_TONES[settings.surface][0]","r17StudioSurfaces[settings.surface][0]")
 swap("   width:roadWidth.input.valueAsNumber,curve:roadRanges.get('curve').input.valueAsNumber,", """   weathering:roadRanges.get('weathering').input.valueAsNumber,
   width:roadWidth.input.valueAsNumber,curve:roadRanges.get('curve').input.valueAsNumber,""")
 swap("of roadRanges){input.value=values[key];display();}", "of roadRanges){input.value=values[key]??r17Default[key];display();}")
 return src
