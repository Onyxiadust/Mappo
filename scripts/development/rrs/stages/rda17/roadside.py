"""RDA-17. Install independent roadside decorations and the rural placement pass."""
from pathlib import Path
here=Path(__file__).resolve().parent
def apply(src):
    def swap(a,b):
        nonlocal src
        assert src.count(a)==1,(a[:90],src.count(a))
        src=src.replace(a,b)
    def js(name):return (here/(name+'.js')).read_text()
    swap('const dailyDefs={...civicDefs,',"""const roadsideDefs={
 tuft:['Grass tuft',1.31,1.18,['Spring','Meadow','Dry'],'A clump of wild grass for road verges and open ground.'],
 wildflowers:['Wildflowers',1.54,1.32,['Daisies','Buttercups','Cornflowers'],'A loose cluster of flowers among leaves.'],
 pebbles:['Roadside stones',2.4,1.44,['Limestone','Granite','Ochre'],'A group of smooth stones. Change the density to scatter more pebbles.'],
 forksign:['Fork signpost',2.58,1.76,['Honey oak','Cedar','Weathered'],'Two wooden arrows. Change the angle between them to match a fork.']
};
const dailyDefs={...roadsideDefs,...civicDefs,""")
    swap("'riverstone',...royalPlants", "'riverstone','tuft','pebbles','wildflowers',...royalPlants")
    swap("'rubble','shells'].includes(k)?'density'", "'rubble','shells','pebbles'].includes(k)?'density'")
    # An unstyled trough remains a stone trough in old maps and in town.
    swap('const dailyDefs={...roadsideDefs,',"""const dailyDefs={
 trough:['Water trough',2.45,1.02,['Stone','Timber'],'A drinking trough for animals at a stable or rest stop.'],
 ...roadsideDefs,""")
    swap(" if(Object.hasOwn(dailyDefs,k)){"," if(k!=='trough'&&Object.hasOwn(dailyDefs,k)){")
    swap("if(k==='trough')plane(0,()=>{","if(k==='trough')plane(0,()=>{\n"+js('road-trough'))
    swap("  ['trough','Water trough','A stone drinking trough for animals.'],\n","")
    swap("  }else if(Object.hasOwn(streetSizes,o.kind)){", """  }else if(o.kind==='trough'){
   if(Object.hasOwn(o,'variant')&&![0,1].includes(o.variant))nwCanvasFail('Choose a stone or timber trough.');
  }else if(Object.hasOwn(streetSizes,o.kind)){""")
    swap("dailyPicker.value=String(r.variant);","dailyPicker.value=String(r.variant??0);")
    swap('const vergeSizes={dunegrass:', 'const vergeSizes={tuft:.75,pebbles:1.22,wildflowers:.83,forksign:1.07,dunegrass:')
    swap("'outcrop','grit','dunegrass'].includes(kind)?2:0", "'outcrop','grit','dunegrass','pebbles','forksign'].includes(kind)?2:0")
    swap("if(Object.hasOwn(wildDefs,k)){",js('road-props')+" if(Object.hasOwn(wildDefs,k)){")
    swap(" exposed'.split(' '));\n const sites=", " exposed verge fork wayside threshold'.split(' '));\n const sites=")
    swap(" add('dunegrass','wilderness", """ add('tuft','rural wilderness verge','roadside');
 add('wildflowers','rural wilderness verge','roadside');
 add('pebbles','rural rocky verge','roadside');
 add('forksign','rural public fork','roadside');
 add('dunegrass','wilderness""")
    swap(" add('lantern signpost bollard grate','public civic','roadside');", """ add('lantern','public civic threshold','roadside');
 add('signpost bollard grate','public civic','roadside');""")
    swap("add('bench','commercial public formal'", "add('bench','commercial public formal wayside'")
    swap("add('hitch trough','commercial livestock'", "add('hitch trough','commercial livestock wayside'")
    swap("add('crate cask','commercial storage','cluster','stall merchant');", """add('crate','commercial storage wayside','cluster','stall merchant');
 add('cask','commercial storage','cluster','stall merchant');""")
    swap("add('haystack bale grainbag','agricultural storage','corner','farmwagon cropbed');", """add('grainbag','agricultural storage wayside','corner','farmwagon cropbed');
 add('haystack bale','agricultural storage','corner','farmwagon cropbed');""")
    swap(" enable('lantern signpost", """ enable('tuft wildflowers pebbles forksign','street');
 enable('lantern signpost""")
    swap(" pads:'water lily lilies", """ tuft:'grass grasses tuft tussock weed roadside wild verge meadow country rural',
 wildflowers:'daisies wildflowers flowers buttercup cornflower verge meadow rural roadside',
 pebbles:'rock pebble stones gravel road verge rural shoulder',
 forksign:'sign post arrows fork trail junction crossroads turn wayside directions wooden rural',
 pads:'water lily lilies""")
    swap(" groundDetail:yardNumber(0,100),density:", " forkAngle:yardNumber(40,180),groundDetail:yardNumber(0,100),density:")
    swap("  if(o.groundDetail!==undefined&&!Number.isInteger(o.groundDetail))", """  if(Object.hasOwn(o,'forkAngle')&&(o.kind!=='forksign'||!Number.isInteger(o.forkAngle)||o.forkAngle<40||o.forkAngle>180))nwCanvasFail('Choose a fork sign angle between 40 and 180 degrees.');
  if(o.groundDetail!==undefined&&!Number.isInteger(o.groundDetail))""")
    swap("  <label data-wild style=", """  <label data-fork style="display:none"><span>Fork angle</span><output></output><input type="range" min="40" max="180" step="1" aria-label="Fork angle" title="Changes the angle between the two arrows."></label>
  <label data-wild style=""")
    swap("  const amount=panel.querySelector('[data-wild] input')", """  const forkSlider=panel.querySelector('[data-fork] input'),forkLabel=panel.querySelector('[data-fork] output');
  forkSlider.oninput=()=>{
   if(selected?.r.kind!=='forksign'||drag)return;
   draft={...selected.r,forkAngle:+forkSlider.value};forkLabel.textContent=forkSlider.value+'°';queuePaint();
  };
  forkSlider.onchange=()=>{if(draft&&selected?.r.kind==='forksign')save('edit')};
  const amount=panel.querySelector('[data-wild] input')""")
    swap("   const key=wildControl(r.kind);", """   panel.querySelector('[data-fork]').style.display=r.kind==='forksign'?'grid':'none';
   if(r.kind==='forksign'){forkSlider.value=r.forkAngle??110;forkLabel.textContent=forkSlider.value+'°'}
   const key=wildControl(r.kind);""")
    swap("function surveyParcelYards(",js('road-stops')+"\nfunction surveyParcelYards(")
    swap("  function streetFurniture(){", """  // Portable saves canonicalize record order. Process numeric ordinals
  // before reserving space, so a lexicographic reorder cannot move a stop.
  function roadOrder(a,b){
   return Number(a.slice(a.lastIndexOf(':')+1))-Number(b.slice(b.lastIndexOf(':')+1))||(a<b?-1:a>b?1:0);
  }
  const stableRoads=plan.roads.slice().sort((a,b)=>roadOrder(a.id,b.id));
  function streetFurniture(){""")
    swap("   for(const road of plan.roads){\n    const pts=road.points;", "   for(const road of stableRoads){\n    const pts=road.points;")
    swap("  streetFurniture();\n  // Run after all other outdoor work.", "  streetFurniture();\n"+js('road-placement')+"\n  // Run after all other outdoor work.")
    return src
