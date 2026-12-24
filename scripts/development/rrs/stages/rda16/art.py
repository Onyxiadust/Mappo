"""RDA-16 art, styles and menu integration for shoreline decorations."""
from pathlib import Path
here = Path(__file__).resolve().parent

def apply(src):
    def swap(old,new):
        nonlocal src
        assert src.count(old)==1,(old[:60],src.count(old))
        src=src.replace(old,new)
    # The daily definitions determine admission, yard sizes, drawing bounds,
    # placement validation, hit boxes and the style menus in both places.
    swap("pads:['Lily pads',1.12,1,['Pink','White','Yellow']", "pads:['Lily pads',1.12,1,['Pink','White','Yellow','Leaves only']")
    swap("\n};\nconst wildLines=", """,
 dunegrass:['Dune grass',1.7,1.5,['Gold','Sage','Straw'],'A tuft of windblown beach grass for the upper shore.'],
 shells:['Seashells',2.1,1.28,['Ivory','Rose','Mixed'],'A scatter of scallop and clam shells. Adjust density for a single shell or a cluster.'],
 riverstone:['River stone',3,1.6,['Slate','River','Ochre'],'A partly submerged stone. Rotate its wake to follow the current.']
};
const wildLines=""")
    swap("'grit','denhole',...royalPlants","'grit','denhole','dunegrass','shells','riverstone',...royalPlants")
    swap("'grit','rubble'].includes(k)?'density'","'grit','rubble','shells'].includes(k)?'density'")
    swap(" apple:'orchard trees fruit',pear:",""" pads:'water lily lilies lake pond garden freshwater shallow royal pool',
 cattails:'reeds bank swamp marsh wetland water shore pond wilderness',rushes:'reeds wetland marsh shore pond wilderness water bank',
 shorestones:'wilderness pond river bank water shore pebbles gravel',flotsam:'coast shoreline driftwood branch beach sea wilderness',
 dunegrass:'beach grass coast coastal sand dune sea ocean shoreline wilderness',shells:'shells sand beach coastal seashell clam scallop ocean shoreline wilderness',
 riverstone:'river rock boulder submerged wake ripples current water shoreline wilderness',
 apple:'orchard trees fruit',pear:""")
    swap("const vergeSizes={stump:", "const vergeSizes={dunegrass:.96,stump:")
    swap("['ribs','antlers','outcrop','grit'].includes(kind)?2:0;", "['ribs','antlers','outcrop','grit','dunegrass'].includes(kind)?2:0;")
    # Retain every authored line control point. Give broad radial plants room.
    swap("const step=k==='ruins'?.91:k==='shorestones'?.54:.46;", "const step=k==='ruins'?.91:k==='shorestones'?.54:k==='cattails'?.79:.64;")
    art=(here/'shoreart.js').read_text()
    swap("  plane(0,()=>{\n   if(k==='windfall'||k==='flotsam'){",art+"""  plane(0,()=>{
   if(k==='riverstone')riverStone();
   else if(k==='shells')shellBed();
   else if(k==='dunegrass'||k==='cattails'||k==='rushes')bankGrass();
   else if(k==='windfall'||k==='flotsam'){""")
    start=src.index("   }else if(k==='fern'||k==='rushes'||k==='cattails'){")
    end=src.index("   }else if(k==='mushrooms'){",start)
    swap(src[start:end],"""   }else if(k==='fern'){
    const green=['#9fba4d','#76953e','#d59c45'][v];
    for(let i=0;i<10;i++)local(0,0,tau*i/10+rnd()*.28,()=>{
     const d=.61+rnd()*.18;
     for(let j=1;j<9;j++)for(const sign of [-1,1]){
      const x=d*j/10,l=Math.sin(Math.PI*j/10)*.103;
      path([[x,0],[x+.042,l*sign],[x+.149,l*sign],[x+.067,0]],j%2?green:'#93a542','#394323',.011);
     }
     line(0,0,d,0,'#405728',.035);line(.08,0,d,0,'#edd982',.012);
    });
""")
    swap("""     local(0,rnd()*.23-.12,rnd()-.5,()=>pebble(.16+rnd()*.106));
     local(.16,.24,0,()=>pebble(.08));""","""     const a=rnd()-.5;
     const riverPebble=(x,y,tilt,s)=>local(x,y,tilt,()=>{
      const nx=Math.cos(angle+tilt)-Math.sin(angle+tilt),ny=Math.cos(angle+tilt)+Math.sin(angle+tilt);
      oval(s*ny*.13,s*nx*.13,s,s*.73,shadow,null);
      oval(0,0,s,s*.73,['#a6a49c','#c0afa0','#cc985e'][v],'#786452');
      oval(-s*ny*.18,-s*nx*.13,s*.66,s*.48,'#fff5d477',null);
     });
     riverPebble(a*.095,rnd()*.24-.12,1.35*a,.098+rnd()*.153);
     riverPebble(.16,.24+rnd()*.08,rnd()*tau,.045+rnd()*.06);
     if(rnd()>.42)riverPebble(-.19,-.25,rnd()*tau,.06);
""")
    start=src.index('  function pads(x,y,r,j){')
    end=src.index('  function hedge(x,y,r,i){',start)
    swap(src[start:end],(here/'lilies.js').read_text())
    return src
