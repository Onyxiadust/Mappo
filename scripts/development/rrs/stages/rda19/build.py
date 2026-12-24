"""Rebuild the RDA-19 standalone from the unmodified RDA-18 distribution."""
import hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RDA-18.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='d435f7d00405e6e16b27ebc6951129b213a3e0a4ff5bbceca80d8c6e7cef793a'
def swap(old,new):
 global src
 assert src.count(old)==1,(src.count(old),old[:90])
 src=src.replace(old,new)
def js(name):return (here/(name+'.js')).read_text()+'\n'
swap('Changes meadow, forest floor, soil and roadside texture across the map.', 'Changes grass, soil, village yards and roadside wear across the map.')
swap('Scales automatic grass and soil detail.', 'Scales grass, straw, gravel and other fine ground marks.')
swap('function nwRenderPresentation(ctx,', ''.join(map(js,['land','brush','paint','activity']))+'function nwRenderPresentation(ctx,')
swap('captureBase=null,woods=null,feedbackOnly=false){','captureBase=null,woods=null,feedbackOnly=false,village=null){')
swap("""  if(kind==='settlement')area(a,'#d1d7bf','#7e9078',ground);
  else area(a,'#c4ccb2','#a2ad92',ground);""","""  if(village)ctx.save();
  if(village&&!village.bound)ctx.globalAlpha*=.36;
  if(kind==='settlement')area(a,'#d1d7bf',village?null:'#7e9078',ground);
  else area(a,'#c4ccb2',village?null:'#a2ad92',ground);
  if(village)ctx.restore();""")
swap('  const tile=ground?.parcelFill?.(ctx,a);',"""  if(village&&!village.land.lots.get(a.id)?.custom)continue;
  const tile=ground?.parcelFill?.(ctx,a);""")
swap(' if(groundStyles?.paint.length)nwDrawPaintLayers(',''' if(village)r19Paint(ctx,village.land,{camera,width,height},village.items,coverAmount);
 if(groundStyles?.paint.length)nwDrawPaintLayers(''')
swap('width,height,woods,coverAmount);\n }\n if(terrainOnly)return cliffDepths;',"""width,height,woods,coverAmount);
 if(village)r19Entries(ctx,village.land,{camera,width,height},coverAmount,carrierStyled);
 }
 if(terrainOnly)return cliffDepths;""")
swap("for(const r of plan.paths)if(r.kind!=='bridgeSpan')paletteLine(r,'path.surface','#a89a80');","""for(const r of plan.paths)if(r.kind!=='bridgeSpan'){
  if(village?.land.paths.has(r.id)&&!carrierStyled(r,'path'))continue;
  paletteLine(r,'path.surface','#a89a80');
 }""")
swap('function nwStillBase(owner,scene,view,detailSpan,contrastOutlines){','function nwStillBase(owner,scene,view,detailSpan,contrastOutlines,useDetail=null){')
swap('countryCoverage,view.scatterDetail,view.roadDetail,detailSpan,contrastOutlines];','countryCoverage,view.scatterDetail,view.roadDetail,detailSpan,contrastOutlines,useDetail];')
swap('width,height,ratio,mode,quality,groundDetail,view.scatterDetail,scene.scatter,countryCoverage];','width,height,ratio,mode,quality,groundDetail,view.scatterDetail,view.roadDetail,scene.scatter,countryCoverage,vergeDensity,overview];')
swap(' const base=baseOwner?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines):null;',""" const scatterData=!feedbackOnly&&!physical&&view.scatterDetail&&scene.project?
  nwScatterPresentation(scene.scatter,scene.project,scene.palette):null;
 const village=!feedbackOnly&&!physical&&scene.project&&view.groundDetail&&countryCoverage&&terrainMode==='relief'
  ?r19Frame(plan,scene.project,scene.appearance,scatterData?yardModel(scene.plan,scene.project,scene.scatter,scatterData.instances,scene.appearance):null,terrainOnly?null:yardUI):null;
 const base=baseOwner&&!village?.draft?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines,village?vergeDensity:null):null;""")
swap(' const terrainFrame=motion&&!physical&&!mountainDraft&&!live',' const terrainFrame=motion&&!physical&&!mountainDraft&&!live&&!village?.draft')
swap(""" const scatterData=!feedbackOnly&&!physical&&view.scatterDetail&&scene.project?
  nwScatterPresentation(scene.scatter,scene.project,scene.palette):null;
 const woods=scatterData""",""" const woods=scatterData""")
swap('data.instances,view,scene.appearance,yardUI,motion&&!live);','data.instances,view,scene.appearance,yardUI,motion&&!live,village);')
swap('base?.capture,woods,feedbackOnly);','base?.capture,woods,feedbackOnly,village);')
swap('appearance=null,editor=null,motion=false){\n const data=yardModel(plan,project,source,existing,appearance);\n const items=editor?editor.frame(data):data.items;', '''appearance=null,editor=null,motion=false,prepared=null){
 const data=prepared?.data??yardModel(plan,project,source,existing,appearance);
 const items=prepared?.items??(editor?editor.frame(data):data.items);''')
# Studio draws the same props and ground in its worker and on the main thread.
swap(''' const scenery=target=>{
  const view={camera,width:w,height:h};
  if(wild)nwDrawScatterInstances(target,wild.instances,wild.project,view);
  let entry=decorationPreview.get(scene);''',''' let entry=decorationPreview.get(scene);''')
swap('''  drawParcelYards(target,scene.plan,entry.project,scene.forestDrafts??wild,wild?.instances??[],view,entry.appearance);
 };''',''' const source=scene.forestDrafts??wild,existing=wild?.instances??[];
 const village=mode==='relief'&&countryCoverage&&entry.project?
  r19Frame(scene.plan,entry.project,entry.appearance,yardModel(scene.plan,entry.project,source,existing,entry.appearance),null):null;
 const scenery=target=>{
  const view={camera,width:w,height:h};
  if(wild)nwDrawScatterInstances(target,wild.instances,wild.project,view);
  drawParcelYards(target,scene.plan,entry.project,source,existing,view,entry.appearance,null,false,village);
 };''')
swap("0,0,0,0,null,null,mode==='relief'?woods:null);","0,0,0,0,null,null,mode==='relief'?woods:null,false,village);")
(root/'MappoStudio-RDA-19.html').write_text(src)
print(len(src),hashlib.sha256(src.encode()).hexdigest())
