"""Extend the existing wild-object catalog and its canvas renderer."""
from pathlib import Path

def install(src):
    def replace(a,b):
        nonlocal src
        assert src.count(a)==1,(a,src.count(a))
        src=src.replace(a,b)
    replace("const wildDefs={", """const alpineStyles=['Sandstone','Slate','Lichen'];
const wildDefs={""")
    replace("Rotate its wake to follow the current.']", """Rotate its wake to follow the current.'],
 bedrock:['Exposed bedrock',6.6,3.6,alpineStyles,'Flat fractured slabs for high ledges. Adjust density for more layers and loose flakes.'],
 rockfall:['Fallen stones',5.6,4.3,alpineStyles,'Broken stones spreading downhill from a cliff. Rotate the fan and adjust its density.']""")
    replace("'flotsam','outcrop','scree','grit'", "'flotsam','outcrop','bedrock','rockfall','scree','grit'")
    replace("'pebbles'].includes(k)?'density'", "'pebbles','bedrock','rockfall'].includes(k)?'density'")
    replace("function streetPaint(c,k,v,x,y,z,turn,record){",Path(__file__).with_name('stone.js').read_text()+"\nfunction streetPaint(c,k,v,x,y,z,turn,record){")
    replace("  if(Object.hasOwn(roadsideDefs,k)){","""  if(k==='bedrock'||k==='rockfall'){
   plane(0,()=>paintAlpineStone(c,k,v,angle,z,(record?.density??55)/100,path,circle));
   c.restore();return;
  }
  if(Object.hasOwn(roadsideDefs,k)){""")
    replace("const vergeSizes={","const vergeSizes={bedrock:2.58,rockfall:2.22,")
    replace("'pebbles','forksign'].includes(kind)?2:0","'pebbles','forksign','bedrock','rockfall'].includes(kind)?2:0")
    replace("const tags=new Set('residential domestic modest", "const tags=new Set('rim summit base residential domestic modest")
    replace(" add('windfall stump','woodland", """ add('bedrock','wilderness rocky exposed rim summit','open');
 add('rockfall','wilderness rocky base','cluster');
 add('windfall stump','woodland""")
    replace(" enable('leaflitter windfall", """ enable('bedrock rockfall','landscape');
 enable('leaflitter windfall""")
    replace(" tuft:'grass grasses", """ bedrock:'rock cliff ledge exposed stratum slab ridge sandstone slate lichen outcrop mountain summit geology wilderness',
 rockfall:'stone rock cliff scree talus avalanche gravel sandstone slate lichen mountain geology wilderness',
 tuft:'grass grasses""")
    return src
