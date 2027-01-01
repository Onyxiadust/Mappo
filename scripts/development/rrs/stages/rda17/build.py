"""Build MappoStudio RDA-17 from the unmodified RDA-16 standalone."""
from pathlib import Path
import hashlib,roadside
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RDA-16.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='2c73ac2418a05a696507c1c236751a9e0c85d75c00d279b219ca8d11a47b7e79'
def swap(a,b):
 global src
 assert src.count(a)==1,(a[:88],src.count(a))
 src=src.replace(a,b)
def js(name):return (here/(name+'.js')).read_text()+'\n'
src=roadside.apply(src)
swap('NW_CANVAS_SCHEMA.$defs.objectSettings.properties.mountain={',"""NW_CANVAS_SCHEMA.$defs.objectSettings.properties.roadFinish={
 type:'object',additionalProperties:false,required:['surface','weathering'],
 properties:{surface:{type:'string',enum:['auto','track','gravel','cobbles','dressed','classic']},weathering:{type:'number',minimum:0,maximum:100}}
};
NW_CANVAS_SCHEMA.$defs.objectSettings.properties.mountain={""")
swap(' if(settings.mountain&&',""" if(settings.roadFinish&&(e?.kind!=='road'||!Number.isInteger(settings.roadFinish.weathering)))nwCanvasFail('Choose a road and a whole weathering percentage.');
 if(settings.mountain&&""")
swap('function nwDrawCarrier(ctx,',js('network')+js('surfaces')+js('curbs')+js('verges')+'function nwDrawCarrier(ctx,')
# A local user override sits above a palette. Automatic brings that palette back.
swap("  const edgeSlot=slot.replace('.surface','.edge'),explicit=", """  if(slot==='road.surface'&&carriers?.force?.(record.id)){
   if(offscreen(record.points,record.width/2+2/camera.zoom))return;
   if(carriers(ctx,record,'road'))return;
  }
  const edgeSlot=slot.replace('.surface','.edge'),explicit=""")
swap("  if(carriers&&!pointStyle('junction.surface',j.id,j.position)", """  if(carriers?.force&&(incident.get(j.id)??[]).some(r=>carriers.force(r.id))&&carriers(ctx,j,'junction',incident.get(j.id))===true)continue;
  if(carriers&&!pointStyle('junction.surface',j.id,j.position)""")
swap(" // The receiving lake covers the squared-off end of a cascading channel.",""" if(coverAmount&&terrainMode==='relief'&&carriers?.verges)carriers.verges(ctx,coverAmount);
 // The receiving lake covers the squared-off end of a cascading channel.""")
swap(" const items=editor?editor.frame(data):data.items;",""" const items=editor?editor.frame(data):data.items;
 if(view.groundDetail!==false&&countryCoverage)r17Dust(ctx,data,items,view);""")
old=next(l for l in src.splitlines() if 'const carrier=(target,record,kind,incident)=>' in l)
swap(old,""" const carrier=decorate&&view.roadDetail?r17Carrier(plan,scene.project,scene.appearance,view,scene.worldId,appearance,roadFinishDraft):null;""")
swap('keepRoofs=false,roofDraft=null,lighting=null,mountainDraft=null,','keepRoofs=false,roofDraft=null,lighting=null,roadFinishDraft=null,mountainDraft=null,')
swap("  const characterDraft=cardDraft?.view===view", """  const roadFinishDraft=cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.finish:null;
  const characterDraft=cardDraft?.view===view""")
swap("draft:!!(widthPlan||characterDraft||live","draft:!!(widthPlan||roadFinishDraft||characterDraft||live")
swap('contrastOutlines:!workbench.fullControls,roofDraft,mountainDraft:', 'contrastOutlines:!workbench.fullControls,roofDraft,roadFinishDraft,mountainDraft:')
swap(" nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,[],nwEstateSurface(styled),mode==='relief'?", """ const roadProject=wild?.project??r17StudioProject(scene);
 const street=mode==='relief'?r17Carrier(scene.plan,roadProject,styled,{camera,width:w,height:h},scene.worldId):null;
 nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,roadProject?.world?.entities??[],nwEstateSurface(styled),mode==='relief'?""")
swap('depths,terraces):null,roofs,scenery,null,false,mode,false,null,null,countryCoverage','depths,terraces):null,roofs,scenery,street,false,mode,false,null,null,countryCoverage')
swap("const decorationPreview=new WeakMap();","""const studioRoadProjects=new WeakMap();
function r17StudioProject(scene){
 if(!scene.bytes)return null;
 let project=studioRoadProjects.get(scene);
 if(!project){project=JSON.parse(new TextDecoder().decode(scene.bytes)).project;studioRoadProjects.set(scene,project)}
 return project;
}
const decorationPreview=new WeakMap();""")
swap(' carrier.force=force;',""" carrier.force=force;
 carrier.verges=(ctx,amount)=>{network??=r17Survey(plan,project);r17Edges(ctx,plan,network,view,amount,get)};""")
# Road detail affects the visible verge, which is part of the still base.
swap('countryCoverage,view.scatterDetail,detailSpan,contrastOutlines];','countryCoverage,view.scatterDetail,view.roadDetail,detailSpan,contrastOutlines];')
swap(' starting=false;',""" starting=false;
 // A cold popup should not have to bake all five sample tiles at once.
 if(globalThis.requestIdleCallback){
  const pending=Object.keys(r17Bases);
  const warm=deadline=>{
   if(!gesture&&!doc.hidden&&deadline.timeRemaining()>9){
    while(pending.length&&r17Materials.has(pending[0]))pending.shift();
    if(pending.length)r17Tile(ctx,pending.shift());
   }
   if(pending.length&&!doc.hidden)requestIdleCallback(warm);
  };
  requestIdleCallback(warm);
 }""")
import controls,studio
src=studio.install(controls.install(src))
(root/'MappoStudio-RDA-17.html').write_text(src)
print('RDA-17',len(src),hashlib.sha256(src.encode()).hexdigest())
