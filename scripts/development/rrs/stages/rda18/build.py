"""Assemble the standalone from an unchanged RDA-17 distribution."""
from pathlib import Path
import hashlib,art
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RDA-17.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='3513bde1cd873e89e10e82de49ad5d8f7fee72bcba7411aabb12c54bc7819129'
def swap(old,new):
 global src
 assert src.count(old)==1,(old[:90],src.count(old))
 src=src.replace(old,new)
def js(name):return (here/(name+'.js')).read_text()+'\n'
src=art.install(src)
swap('function terraceTile(style,doc){',js('highlands')+'function terraceTile(style,doc){')
swap('  // Existing world-anchored ground artwork follows terrace tops.',"""  if(gold&&coverAmount)highlandGrass(ctx,highlandBands(plan,entities).get(a.id),finish,worldOrigin,camera.zoom,coverAmount);
  // Existing world-anchored ground artwork follows terrace tops.""")
# Existing user paint is preserved. The generator's 14-sided scree patch
# now gets texture from its real stones and exposed earth.
swap("b.recipeKey!=='meadow')return false;", "!['meadow','scree'].includes(b.recipeKey))return false;")
swap("recipe.material.color===nwWildColors.meadow;", "recipe.material.color===nwWildColors[b.recipeKey];")
swap("exposed verge fork wayside threshold'.split", "exposed verge fork wayside threshold plateau'.split")
for k in ['tuft','wildflowers']:
 swap("add('"+k+"','rural wilderness verge','roadside')","add('"+k+"','rural wilderness verge plateau"+(" summit" if k=='tuft' else "")+"','roadside')")
swap("add('shrub hedge flowers lavender daisy rose','garden residential','border');", """add('shrub','garden residential plateau','border');
 add('hedge flowers lavender daisy rose','garden residential','border');""")
swap("  const openGround=(p,r,forest=null)=>safe(p,r,forest)&&towns.every(poly=>clear(p,poly.outer,r,true,false));", """  const openGround=(p,r,forest=null)=>safe(p,r,forest)&&towns.every(poly=>clear(p,poly.outer,r,true,false));
"""+js('grow'))
# Grade only newly generated wilderness sources. Never thin the user's
# existing trees, suppressed cells or painted scatter during loading.
swap("function nwWildLandscape(grid,p,tune){","function nwWildLandscape(grid,p,tune,levels=null){")
swap(" const plots=nwWildLandscape(grid,p,tune),pipeline=", """ const levels=city.plan?highlandBands(city.plan,project.world.entities):null;
 const plots=nwWildLandscape(grid,p,tune,levels),pipeline=""")
swap("const x=c.x/scale,y=c.y/scale,alt=c.height/summit;", "const x=c.x/scale,y=c.y/scale,alt=relative(c);")
swap(' const summit=natural?sites.reduce((h,c)=>Math.max(h,c?.height??0),1):1;',""" const summit=sites.reduce((h,c)=>Math.max(h,c?.height??0),1);
 const treeLine=Math.max(12,summit);
 const relative=c=>levels?.get(cells[c.i]?.bandId)?.alt??c.height/treeLine;""")
swap("  const kind=farm?(roll<.52?'grain':roll<.78?'pasture':'orchard'):zone?zone.kind:bank?'bank':","""  const exposure=Math.max(0,relative(c));
  const kind=exposure>=.82?'scree':farm?(roll<.52?'grain':roll<.78?'pasture':'orchard'):zone?zone.kind:bank?'bank':""")
swap("  if(zone&&kind==='high'){\n   const rock=Math.round(8+zone.alt*34);", """  const exposure=Math.max(0,relative(c));
  if(exposure>=.82&&kind==='scree')mix={rock:100};
  if(kind==='high'){
   const rock=Math.round(8+exposure*34);""")
swap("density:orchard?1:Math.min(1,density*(1+(tune.treeDensity??0)/120)),", """density:orchard?1:Math.min(1,density*(1+(tune.treeDensity??0)/120))*
     (exposure>=.82?.21:1-.52*Math.max(0,(exposure-.38)/.44)),""")
(root/'MappoStudio-RDA-18.html').write_text(src)
print('RDA-18',len(src),hashlib.sha256(src.encode()).hexdigest())
