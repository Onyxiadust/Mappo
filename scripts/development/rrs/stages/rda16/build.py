"""Build the RDA-16 standalone from its reviewed RV5-08 base."""
import hashlib
from pathlib import Path
import art
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RV5-08.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='4d5a1499a410f601a3748b7f61d35662eabdc11ada99398a7c9e603842856a87'
def swap(a,b):
 global src
 assert src.count(a)==1,(a[:90],src.count(a))
 src=src.replace(a,b)
def snippet(name):return (here/(name+'.js')).read_text()
src=art.apply(src)
swap("shaded shore water ruin'.split", "shaded shore water ruin freshwater calm shallow river rocky current wetland muddy coastal sand exposed'.split")
swap(""" add('rushes cattails shorestones','water shore wilderness','shoreline');
 add('flotsam','shore wilderness','shoreline','shorestones');
 add('outcrop','wilderness rural','open');
 add('scree grit','wilderness rural','cluster','outcrop');""",""" add('rushes','water shore wilderness freshwater river wetland shallow','shoreline');
 add('cattails','water shore wilderness freshwater wetland muddy shallow','shoreline');
 add('shorestones','water shore wilderness river rocky freshwater coastal','shoreline');
 add('flotsam','shore wilderness coastal exposed','shoreline','shorestones');
 add('outcrop','wilderness rural rocky river freshwater','open');
 add('scree','wilderness rural','cluster','outcrop');
 add('grit','wilderness rural river rocky','cluster','outcrop');
 add('dunegrass','wilderness shore coastal sand exposed','shoreline');
 add('shells','wilderness shore coastal sand','shoreline');
 add('riverstone','wilderness water river rocky current shallow','water');""")
swap(" add('pads koi','garden water','water','lilypond mirrorpool');", """ add('koi','garden water','water','lilypond mirrorpool');
 add('pads','garden water freshwater calm wetland shallow','water','lilypond mirrorpool');""")
swap("add('fishnet','fishing shore domestic commercial'", "add('fishnet','fishing shore domestic commercial freshwater'")
swap("add('fern mushrooms','woodland shaded garden','shade'", "add('fern mushrooms','woodland shaded garden freshwater','shade'")
swap("shorestones cattails rushes flotsam outcrop scree','landscape'", "shorestones cattails rushes flotsam outcrop scree riverstone dunegrass shells','landscape'")
swap('function surveyParcelYards(',snippet('habitat')+'\nfunction surveyParcelYards(')
swap('  function safe(p,r,forest=null){',"""  function nearShoreRim(p){
   const box={left:p.x-6,right:p.x+6,top:p.y+6,bottom:p.y-6};
   const edges=new Set(large);
   visit(box,key=>{for(const o of bins.get(key)??[])if(o.rim)edges.add(o)});
   for(const o of edges)if(o.rim&&nwEstateNear(box,o.bounds))
    for(const poly of o.ps)if([poly.outer,...poly.holes].some(ring=>!clear(p,ring,6,true,null)))return true;
   return false;
  }
  function safe(p,r,forest=null,shore=null){""")
swap("     const gap=forest&&o.house?forest.buildingClearanceMetres:", """     if(shore&&o.water){
      // Check the entire rotated footprint against its intended surface.
      // An island is dry. The wet side cannot enter a hole or a second
      // body. The same obstacle grid still protects bridges and approaches.
      const radius=r+.09;
      if(shore.wet&&poly===shore.poly)continue;
      if(!clear(p,poly.outer,radius,true,false)&&!poly.holes.some(h=>clear(p,h,radius,true,true)))return false;
      continue;
     }
     const gap=forest&&o.house?forest.buildingClearanceMetres:""")
start=src.index("   if(e.kind!=='waterBody')continue;\n   for(const poly of e.polygons){",src.index(' function outside(){',src.index('function surveyParcelYards(')))
end=src.index('  }\n  streetFurniture();',start)
swap(src[start:end],snippet('place'))
from water import install
src=install(src)
(root/'MappoStudio-RDA-16.html').write_text(src)
print('RV5-08 → RDA-16',len(src),hashlib.sha256(src.encode()).hexdigest())
