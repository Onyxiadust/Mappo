// The scatter picker has a different geometry contract from polygon picks.
// Compare it with an independent nearest-centre scan using the same displayed
// radius that nwDrawScatterInstances consumes, including the tapered fringe.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const examples=[
 ['Fernford',106,'9b4839a1a06e85408f759d56f7c1ca04c756369208a23133a4fe1b9964e5bfb6'],
 ['Wildmere',644,'e377ad34cb7d20cbdc120578eb78ac3fe626611b171e0802da25ae3fc7d59a11']
];

// The legacy input, before planting, is still the scatter geometry used
// to assign the sites. Exercise both pickers on those exact instances.
function canopy(api,reader=api){
 return examples.map(([name,count,expected])=>{
  const file=opened(join(__dirname,'../rrs/fixtures',name+'-RDA-20.mappo.json'));
  assert.equal(file.sha256,expected);
  const host=reader.nwCreateEditorHost();
  host.open(new Uint8Array(file.bytes));
  const view=host.view(),{scatter,project,palette}=reader.nwPngScene(view);
  const {instances}=api.nwScatterPresentation(scatter,project,palette);
  const original=sha(JSON.stringify(instances));
  const woods=api.nwWoodSets.get(instances);
  const trees=[...woods.plots.values()].flatMap(plot=>plot.trees);
  const reduced=trees.filter(t=>api.r20CrownRadius(t,project,75)<t.radius);
  assert.equal(reduced.length,count);
  const rows=[];
  let misses=0,hits=0,fringe=0;
  for(const amount of [0,75,100]){
   const display=api.nwScatterDisplay(project,api.nwCreateStructureMeter(),amount);
   const radii=new Map(instances.map(t=>[t,display(t).radius]));
   for(const tree of reduced){
    const radius=radii.get(tree);
    assert.equal(radius,api.r20CrownRadius(tree,project,amount));
    assert(amount?radius>0&&radius<tree.radius:radius===tree.radius);
   }
   function check(p,key){
    let best=null,nearest=Infinity;
    for(const t of instances){
     if(t.sourceKey!==key)continue;
     const d=Math.hypot(t.x-p.x,t.y-p.y);
     if(d<nearest&&d<=radii.get(t)){best=t;nearest=d}
    }
    const actual=api.nwScatterPick(instances,project,key,p,amount);
    assert.strictEqual(actual,best);
    if(best)hits++;else misses++;
    rows.push([amount,p,key,best?.id??null]);
    return actual;
   }
   for(let i=0;i<12;i++){
    const tree=reduced[Math.floor(i*count/12)],radius=radii.get(tree);
    const pick=dx=>check({x:tree.x+dx,y:tree.y},tree.sourceKey);
    assert.strictEqual(pick(0),tree);
    pick(radius-1e-7);
    assert.notStrictEqual(pick(radius+1e-7),tree);
    const edge=(tree.radius+api.r20CrownRadius(tree,project,75))/2;
    if(amount){
     assert.notStrictEqual(pick(edge),tree);
     fringe++;
    }else pick(edge);
    assert.equal(check({x:tree.x,y:tree.y},'absent-source'),null);
   }
  }
  assert.equal(sha(JSON.stringify(instances)),original);
  assert.strictEqual(host.view(),view);
  assert.equal(opened(file.path).sha256,expected);
  return {name,tapered:count,comparisons:rows.length,hits,misses,fringe,signature:sha(JSON.stringify(rows))};
 });
}
module.exports={canopy};
