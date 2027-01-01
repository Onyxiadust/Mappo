from pathlib import Path

def patch(src):
 def edit(old,new):
  nonlocal src
  assert src.count(old)==1,(src.count(old),old)
  src=src.replace(old,new)
 edit('const nwWoodSets=new WeakMap();',Path(__file__).with_name('crowns.js').read_text()+'\nconst nwWoodSets=new WeakMap();')
 edit(' nwWoodland(value.instances,state.sources,palette,null,project.world.entities);',' r20CrownSurvey(nwWoodland(value.instances,state.sources,palette,null,project.world.entities),project);')
 edit('wild.forestLayers,scene.plan.areas):null;','wild.forestLayers,scene.plan.areas):null;\n r20CrownSurvey(woods,wild?.project);')
 edit('marks.push({x:t.x,y:t.y,r,radius,bush,v:(t.priority>>>0)%4});','marks.push({tree:t,x:t.x,y:t.y,r,radius,bush,v:(t.priority>>>0)%4});')
 edit("dab(high?'high':'moss',m.v,x,y,m.radius*z,m.bush?.36:.58);","""const taper=(plot.weights?.get(m.tree)??0)*amount/100;
  dab(high?'high':'moss',m.v,x,y,m.radius*z*(1-.53*taper),(m.bush?.36:.58)*(1-.62*taper));""")
 edit("dab('soil',m.v,x,y,Math.min(m.r*1.49,m.radius)*z,.44);","""const taper=(plot.weights?.get(m.tree)??0)*amount/100;
  dab('soil',m.v,x,y,Math.min(m.r*1.49,m.radius)*z*(1-taper),.44);""")
 # Fit the full extent so the same PNG frame also works at zero coverage.
 edit('const display=nwScatterDisplay(scene.project,nwCreateStructureMeter());','const display=nwScatterDisplay(scene.project,nwCreateStructureMeter(),0);')
 edit('function nwScatterDisplay(project,meter){','function nwScatterDisplay(project,meter,amount=countryCoverage){')
 edit("if(i.appearance.kind!=='stamp')return {radius:i.radius};","if(i.appearance.kind!=='stamp')return {radius:r20CrownRadius(i,project,amount)};")
 edit('function nwDrawScatterInstances(ctx,instances,project,view){','function nwDrawScatterInstances(ctx,instances,project,view,amount=view.groundDetail===false?0:countryCoverage){')
 edit('zoom=camera.zoom,display=nwScatterDisplay(project,meter);','zoom=camera.zoom,display=nwScatterDisplay(project,meter,amount);')
 edit('nwDrawScatterInstances(target,data.instances,scene.project,view);',"nwDrawScatterInstances(target,data.instances,scene.project,view,terrainMode==='relief'&&view.groundDetail?countryCoverage:0);")
 edit('nwDrawScatterInstances(target,wild.instances,wild.project,view);',"nwDrawScatterInstances(target,wild.instances,wild.project,view,mode==='relief'?countryCoverage:0);")
 edit('function nwScatterPick(instances,project,key,p){\n const display=nwScatterDisplay(project,nwCreateStructureMeter()),','function nwScatterPick(instances,project,key,p,amount=countryCoverage){\n const display=nwScatterDisplay(project,nwCreateStructureMeter(),amount),')
 edit('function nwMountScatterEditor({doc,canvas,view,camera,busy,api,currentReview,cancel,repaint,status,onError}){','function nwMountScatterEditor({doc,canvas,view,camera,busy,api,currentReview,cancel,repaint,status,onError,crownAmount=()=>countryCoverage}){')
 edit('nwScatterPick(data.instances,draft.base.document.project,selected,p);','nwScatterPick(data.instances,draft.base.document.project,selected,p,crownAmount());')
 edit('picked.radius*c.zoom+3','r20CrownRadius(picked,draft.base.document.project,crownAmount())*c.zoom+3')
 edit('scatterEditor=nwMountScatterEditor({doc,canvas,view:',"scatterEditor=nwMountScatterEditor({doc,canvas,crownAmount:()=>el('nw-ground-detail').checked&&(displayUI?.terrainMode??'relief')==='relief'?countryCoverage:0,view:")
 return src
