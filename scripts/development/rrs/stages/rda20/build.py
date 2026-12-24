"""Rebuild the single-file app from the exact RDA-19 release candidate."""
from pathlib import Path
import hashlib,runpy
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RDA-19.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='0b4f8056cd8ff6bb2cb0acbe69ff2524c28f6b5f143394abafaa3b1eebc68a7a'
def swap(a,b):
 global src
 assert src.count(a)==1,(a[:70],src.count(a))
 src=src.replace(a,b)
def js(k):return (here/(k+'.js')).read_text()+'\n'
swap('Changes grass, soil, village yards and roadside wear across the map.','Blends grass, woodland, rock, wet banks and worn ground around roads and homes.')
swap('Scales grass, straw, gravel and other fine ground marks.', 'Adjusts small flowers, reeds, leaves, gravel and other ground details.')
swap('const r19Dyes={','const r19Dyes={moss:[109,137,59],marsh:[88,119,69],fen:[86,98,62],reedy:[154,165,68],stony:[199,170,113],gravel:[159,141,103],wild:[159,181,79],hay:[208,191,101],edge:[120,151,70],')
swap('function nwRenderPresentation(ctx,',js('border')+js('marks')+js('texture')+js('paint')+'function nwRenderPresentation(ctx,')
swap(" paintTags(terraceLabels);\n for(const a of plan.areas)if(a.kind==='parcel'){",""" paintTags(terraceLabels);
 if(coverAmount&&terrainMode==='relief')r20Paint(ctx,plan,{camera,width,height},village,woods,coverAmount,cliffDepths);
 for(const a of plan.areas)if(a.kind==='parcel'){""")
swap('contrastOutlines,village?vergeDensity:null):null;', 'contrastOutlines,vergeDensity):null;')
patch=here/'canopy/patch.py'
# The canopy survey and matching hit testing are required for every build.
src=runpy.run_path(str(patch))['patch'](src)
(root/'MappoStudio-RDA-20.html').write_text(src)
print(len(src),hashlib.sha256(src.encode()).hexdigest())
