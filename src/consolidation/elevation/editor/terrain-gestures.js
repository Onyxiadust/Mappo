// terrain gestures · preview-app.js
import {
  nwCreateStructureMeter, nwDiagnosticCodeIs, nwGeoBox, nwGeoBoxesMeet, nwGeoPolyBox, nwGeoRingsMeet,
  nwGeometryPointLocation, nwGeometryPolygonsContact, nwLiveTranslation, nwValidateAreaShape, nwVertexTarget,
} from "mappo:native";

export function terrainStamp(view,id){
 const plan=view.plan,a=plan.areas.find(a=>a.kind==='terrainBand'&&a.id===id);
 if(!a)return null;
 const {areas}=nwLiveTranslation(plan,view.document.project,id,false);
 const b=nwGeoBox(a.polygons[0].outer,nwCreateStructureMeter());
 return {areas:[a,...areas.filter(row=>row.id!==id)],anchor:{x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2},ids:[id],terrain:true,mode:'copy'};
}

export function terrainDragIssue(g,q){
 const m=nwCreateStructureMeter(120000);
 try{
  const ring=q.polygons[0].outer;
  nwValidateAreaShape({geometry:{kind:'area',polygons:q.polygons}},m);
  if(!g.terrainFamily){
   const rows=g.base.document.project.world.entities.filter(e=>e.kind==='terrainBand');
   const parent=rows.find(e=>e.id===q.targetId).payload.parentId;
   g.terrainFamily=rows.filter(e=>e.id!==q.targetId&&(e.id===parent||e.payload.parentId===parent||e.payload.parentId===q.targetId))
    .map(e=>({relation:e.id===parent?'parent':e.payload.parentId===q.targetId?'child':'sibling',
     polygons:e.geometry.polygons,box:nwGeoPolyBox(e.geometry.polygons,m)}));
  }
  const box=nwGeoBox(ring,m);
  for(const {relation,polygons,box:other} of g.terrainFamily){
   if(relation==='sibling'){
    if(nwGeoBoxesMeet(box,other)&&nwGeometryPolygonsContact(q.polygons,polygons,m))return 'Leave a gap between the two outlines.';
    continue;
   }
   const parent=relation==='parent'?polygons:q.polygons;
   const inner=relation==='parent'?ring:polygons[0].outer;
   if(nwGeometryPointLocation(inner[0],parent,m)!=='inside'||nwGeoRingsMeet(inner,parent[0].outer,m))
    return relation==='parent'?'Keep this outline inside the level below it.':'Keep the smaller outline inside this one.';
  }
 }catch(error){
  if(!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))return 'Keep the edges apart and avoid crossing them.';
 }
 return '';
}

export function nwEditorRoutineVertexGesture(review,ids,request){
 if(request?.operation==='terrain-reshape'){
  const id=request.targetId,e=review?.effects?.[0],intent=review?.intent;
  return !!id&&Array.isArray(ids)&&ids.length===1&&ids[0]===id&&
   intent?.operation===request.operation&&intent.targetId===id&&
   review.connectivity?.mode==='strict'&&review.connectivity.authorizedLossIds?.length===0&&
   !review.policyTransfers?.length&&!review.rerouted&&!review.switchbacks&&
   [request,intent,review].every(x=>!x.allowAccessLoss&&!x.allowReconstruction&&!x.allowClearance)&&
   review.effects?.length===1&&e?.id===id&&e.kind==='terrainBand'&&e.action==='reshape'&&e.actor==='manual';
 }
 if(!review||!Array.isArray(ids)||ids.length!==1||!request||!['vertex-move','edge-move','corner-move','container-reshape-polygon'].includes(request.operation))return false;
 const id=ids[0],target=request.operation==='container-reshape-polygon'?request.targetId:nwVertexTarget(request);
 if(target!==id||review.connectivity?.mode!=='strict'||review.connectivity.authorizedLossIds?.length!==0||request.allowAccessLoss===true||review.intent?.allowAccessLoss===true||review.policyTransfers?.length)return false;
 const effects=review.effects;
 return Array.isArray(effects)&&effects.length===1&&effects[0].id===id&&['parcel','building','region','settlement'].includes(effects[0].kind)&&effects[0].action==='reshape'&&(effects[0].actor===undefined||effects[0].actor==='manual');
}

export function nwEditorConnectivityText(review){
 if(review?.rerouted)return review.rerouted===1?'The road needs a bend to fit the hillside. Check the new route before applying.':review.rerouted+' road sections need bends. Check the new route before applying.';
 if(review?.switchbacks)return review.switchbacks===1?'The direct climb is too steep. Review the switchback before applying.':'The road needs '+review.switchbacks+' switchbacks. Review the bends before applying.';
 if(review?.strategy==='roadside-landing')return 'Create a level section of road for the driveway.';
 if(!review)return '';
 if(['simplify-landings','refit-landings','automatic-landings'].includes(review.strategy)&&!review.connectivity?.authorizedLossIds?.length){
  const driveways=review.effects.filter(e=>e.kind==='accessPath'&&e.action==='reshape').length;
  if(driveways){
   const action=review.strategy==='simplify-landings'?'Remove extra landings':review.strategy==='refit-landings'?'Adjust landings':'Add landings';
   return action+' and reconnect '+driveways+(driveways===1?' driveway.':' driveways.');
  }
 }
 if(review.strategy==='simplify-landings'&&!review.connectivity?.authorizedLossIds?.length){
  const n=review.effects.reduce((n,e)=>n+(e.kind==='junction'?(e.action==='retire'?1:e.action==='create'?-1:0):0),0);
  return 'This edit removes '+n+(n===1?' unnecessary landing.':' unnecessary landings.');
 }
 if(review.strategy==='refit-landings'){
  const n=review.effects.filter(e=>e.kind==='junction'&&e.action==='create').length;
  return n?'Landings shift along the road and '+n+(n===1?' new landing is':' new landings are')+' added.':'Landings shift along the road to stay clear of cliffs.';
 }
 if(review.strategy==='automatic-landings'||review.vertexPlan?.landingKind){
  const n=review.effects.filter(e=>e.kind==='junction'&&e.action==='create').length;
  if(n&&!review.connectivity?.authorizedLossIds?.length)return 'This edit adds '+n+(n===1?' landing':' landings')+' to follow the hillside.';
 }
 const connectivity=review.connectivity;
 const ids=connectivity?.authorizedLossIds??[],op=review.intent?.operation;
 let message=op==='access-disconnect'?'Explicit disconnect — review affected records before Apply':
  op==='access-reconnect'?'Reconnect access — review affected records before Apply':
  op==='access-regenerate'?'Regenerate access — review replacement records before Apply':
  connectivity?.mode!=='permissive'?'Strict connectivity preservation':
  ids.length?'Access loss — '+ids.length+' building(s) will become disconnected. Review before Apply: '+ids.join(', '):'Permissive recovery — no new disconnections';
 if(op==='access-disconnect'&&ids.length)message+=': '+ids.join(', ');
 if(connectivity?.createdDisconnectedIds?.length)message+=' | '+connectivity.createdDisconnectedIds.length+' copied building(s) remain disconnected: '+connectivity.createdDisconnectedIds.join(', ');
 // Count only actual reviewed access-path effects. A creation and retirement
 // may concern different consumers, so do not infer one-to-one replacements.
 const paths=(review.effects??[]).filter(e=>e.kind==='accessPath');
 const counts=new Map();for(const e of paths)counts.set(e.action,(counts.get(e.action)||0)+1);
 const labels={create:'created',retire:'retired',reshape:'reshaped',move:'moved'};
 const changes=[...counts].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([action,n])=>n+' '+(Object.hasOwn(labels,action)?labels[action]:action));
 message+=' | Access paths: '+(changes.length?changes.join(', '):'no changes');
 if(review.authorityImpact)message+=' | '+(review.authorityImpact.authorityPreserved?'Effective permissions preserved':'Effective permissions change')+' across '+review.authorityImpact.records.length+' affected surviving records';
 if(review.policyTransfers?.length){
  message+=' | Direct rule transfers ('+review.policyTransfers.length+'): '+review.policyTransfers.map(r=>r.from+' → '+r.to+' ['+r.actor+' / '+r.action+' / '+r.decision+']').join('; ');
 }else if(op==='access-regenerate'&&review.intent.transferPolicy===true)message+=' | No direct rules to transfer';
 return message;
}

export function mountainDirection(doc,choose){
 const group=doc.createElement('div');
 group.id='nw-mountain-direction';
 group.setAttribute('role','group');
 group.setAttribute('aria-label','Change elevation');
 group.hidden=true;
 doc.getElementById('nw-review-state').after(group);
 const buttons=[['Raise',10000,'Raise the outlined ground by 10 m.'],['Lower',-10000,'Lower the outlined ground by 10 m.']].map(([name,delta,hint])=>{
  const button=doc.createElement('button');
  button.type='button';button.textContent=name;button.title=hint;
  button.id='nw-mountain-'+name.toLowerCase();
  button.onclick=()=>choose(delta);
  group.append(button);
  return {button,delta};
 });
 let last;
 return draft=>{
  const next=draft?.mountain?draft.deltaMm:null;
  if(next===last)return;
  last=next;group.hidden=next===null;
  for(const {button,delta} of buttons)button.setAttribute('aria-pressed',String(delta===next));
 };
}

export function nwMountainBase(plan,point){
 const m=nwCreateStructureMeter();
 let base=null;
 for(const row of plan.areas){
  m.spend();
  if(row.kind!=='terrainBand')continue;
  const hit=nwGeometryPointLocation(point,row.polygons,m);
  if(hit==='boundary')return null;
  if(hit==='inside'&&(!base||row.depth>base.depth))base=row;
 }
 return {id:base?.id??null,heightMm:base?.heightMm??0};
}
