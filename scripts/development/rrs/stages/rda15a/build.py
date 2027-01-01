from pathlib import Path
src=Path('MappoStudio-RDA-15.html').read_text()
def sub(a,b):
 global src
 assert src.count(a)==1,(a,src.count(a))
 src=src.replace(a,b)
for hook,file in [('function nwPaletteRenderIndex(palette){','meadow'),('function nwEvaluateScatter(state,project,m=nwCreateStructureMeter(),palette=null){','clearance')]:
 sub(hook,Path('rda15a/'+file+'.js').read_text()+'\n'+hook)
sub('  operations:layer.operations.map(operation=>({\n   shape:operation.shape,erase:', '''  operations:layer.operations.filter(op=>!nwDefaultMeadow(palette,layer,op)).map(operation=>({
   shape:operation.shape,erase:''')
sub(" const round=x=>Math.round(x*1000)/1000||0;\n for(const s of state.sources){", """ const round=x=>Math.round(x*1000)/1000||0;
 let crownClear;
 for(const s of state.sources){
  const first=instances.length,retry=[];
  const grove=s.operations[0]?.key==='grove'&&s.operations[0].mode==='paint';""")
sub('if(!keep||suppressed.has(c.id))continue;if(++sourceCount>', '''if(!keep||suppressed.has(c.id))continue;
   // Apply after priority resolution, so removing a tree at the rim
   // cannot promote a neighbour and shuffle otherwise unaffected trees.
   if(grove&&c.appearance.kind==='builtin'&&['oak','pine','shrub'].includes(c.appearance.key)){
    crownClear??=nwForestRims(project.world.entities,m);
    if(!crownClear(c,c.radius)){retry.push(c);continue;}
   }
   if(++sourceCount>''')
sub('   const stands=[];\n   for(const plot of woods.plots.values()){','''   const stands=[],crownClear=nwForestRims(plan.areas,m);
   for(const plot of woods.plots.values()){''')
sub('     return openGround(p,r,source.exclusions);','     return openGround(p,r,source.exclusions)&&crownClear(p,r);')

begin=src.index('  function candidate(ix,iy)',src.index('function nwEvaluateScatter('))
a=src.index('if(Math.abs(p.x)+r>',begin)
b=src.index('   row={id:s.key',a)
fit=src[a:b]
src=src[:begin]+"  function allowed(p,r){\n   "+fit.replace('return null;', 'return false;')+"   return true;\n  }\n"+src[begin:a]+"if(!allowed(p,r))return null;\n"+src[b:]
end="instances.push(c);}\n }\n return {instances,summary:"
sub(end,"instances.push(c);}\n"+Path('rda15a/retry.js').read_text()+" }\n return {instances,summary:")
sub('function nwWoodland(instances,sources,palette,links=null){','function nwWoodland(instances,sources,palette,links=null,areas=null){')
sub('old.palette===palette&&old.sources===sources','old.palette===palette&&old.sources===sources&&old.areas===areas')
sub(' const key=[];\n for(const p of plots.values()){',''' const key=[];
 let gapClear;
 for(const p of plots.values()){''')
sub('  p.gaps=nwWoodOpenings(p);','''  p.gaps=nwWoodOpenings(p);
  // A run of unplantable ledges is not a glade. Keep the warm wash
  // and its clear space confined to an actual opening on one shelf.
  if(areas&&p.gaps.length){
   gapClear??=nwForestRims(areas,nwCreateStructureMeter());
   p.gaps=p.gaps.filter(g=>gapClear(g,g.r*1.48));
  }''')
sub('p.source.exclusions,p.source.suppressed,p.shape]);','p.source.exclusions,p.source.suppressed,p.shape,p.gaps]);')
sub(' const set={palette,sources,plots,key:JSON.stringify(key)};', ' const set={palette,sources,areas,plots,key:JSON.stringify(key)};')
sub('nwWoodland(value.instances,state.sources,palette);','nwWoodland(value.instances,state.sources,palette,null,project.world.entities);')
sub('nwWoodland(wild.instances,wild.sources,wild.palette,wild.forestLayers):null','nwWoodland(wild.instances,wild.sources,wild.palette,wild.forestLayers,scene.plan.areas):null')
Path('MappoStudio-RDA-15A.html').write_text(src)
