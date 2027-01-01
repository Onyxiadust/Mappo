// Exact front-to-back order, not just the first target. Coordinates are in
// metres until the live editor's nameplate check, which uses CSS pixels.
const assert=require('node:assert/strict');
const rectangle=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const area=(id,kind,outer,depth=0,holes=[])=>({id,kind,depth,polygons:[{outer,holes}]});
const ids=hits=>hits.map(x=>x.id);

function priority(api){
 const areas=[
  area('roof','building',rectangle(-.5,-.5,1,1)),
  area('shop','building',rectangle(27,27,3,3)),
  area('parcel','parcel',rectangle(-6,-3,12,6)),
  area('rim','settlement',rectangle(-.4,-20,30,40)),
  area('inside','settlement',rectangle(-40,-40,80,80)),
  area('halo','settlement',rectangle(-12,-20,11.2,40)),
  area('outer','region',rectangle(-60,-60,120,120),1),
  area('inner','region',rectangle(-14,-14,28,28),3),
  area('band','terrainBand',rectangle(-70,-70,140,140))
 ];
 const points=[{x:-15,y:0},{x:15,y:0}];
 const roads=[{kind:'road',id:'road',width:3,points}];
 const paths=[{kind:'bridgeSpan',id:'deck',width:2,points},{kind:'accessPath',id:'path',width:1,points}];
 const junctions=[{id:'node',kind:'junction',position:{x:0,y:0}}];
 const plan={areas,roads,paths,junctions};
 const all=[...areas,...roads,...paths,...junctions];
 const entities=all.map(({id,kind})=>({id,kind,origin:id==='shop'?'authored':'generated'}));
 const view={plan,document:{project:{world:{entities,relations:[]}}}};
 const panel=api.selectionPanel({view:()=>view});
 const ordered=['roof','node','deck','path','road','parcel','inner','outer','rim','inside','halo','band'];
 const reports={};
 function check(label,scene,p,zoom,expected){
  const camera={zoom},allowed=new Set([...ids(all),...ids(scene.areas)]);
  const scan=data=>api.edge(data,p,camera,allowed,api.pick(data,p,camera));
  const full=scan(scene),local=scan(api.window(scene,p,zoom));
  assert.deepEqual(local,full,label+' indexed');
  assert.deepEqual(ids(local),expected,label+' priority');
  reports[label]=expected;
  return local;
 }
 const hits=check('nested',plan,{x:0,y:0},10,ordered);
 check('noRegions',{...plan,areas:areas.filter(a=>a.kind!=='region')},{x:0,y:0},10,
  ['roof','rim','node','deck','path','road','parcel','inside','halo','band']);
 const tiny={areas:[areas[0]],roads:[],paths:[],junctions:[]};
 for(const offset of [-1e-7,0,1e-7]){
  check('tiny '+offset,tiny,{x:(1.6+offset)/.5,y:0},.5,offset>0?[]:['roof']);
  check('outer halo '+offset,{...tiny,areas:[area('rim','settlement',rectangle(0,-8,8,16))]},{x:-(12+offset)/8,y:0},8,offset>0?[]:['rim']);
 }
 const holes={...tiny,areas:[area('town','settlement',rectangle(-8,-8,16,16),0,[rectangle(-3,-3,6,6)])]};
 check('hole',holes,{x:0,y:0},10,[]);
 check('hole rim',holes,{x:2,y:0},10,['town']);
 for(let i=0;i<hits.length;i++){
  const current=[hits[i].id];
  assert.equal(api.nwNextOverlap(hits,current),ordered[(i+1)%hits.length]);
  assert.deepEqual(api.nwContextSelection(current,hits,false,true),current);
  assert.deepEqual(api.nwContextSelection(current,hits),['roof']);
 }
 assert.equal(api.nwNextOverlap(hits,['roof','node'],true),'deck');
 assert.deepEqual(api.nwContextSelection(['parcel','deck'],hits),['parcel','deck']);
 const signs=[{id:'shop',x:400,y:300,w:56}],camera={x:0,y:0,zoom:10};
 function point(label,options,x=400,y=300){
  panel.configure({camera,...options});
  return reports[label]=ids(panel.hits({x,y}));
 }
 assert.deepEqual(point('tool',{}),ordered);
 assert.deepEqual(point('nameplate',{signs}),['shop',...ordered]);
 assert.deepEqual(point('same roof',{signs:[{...signs[0],id:'roof'}]}),ordered);
 assert.deepEqual(point('missing sign',{signs:[{...signs[0],id:'removed'}]}),ordered);
 assert.equal(point('move',{signs,move:true})[0],'node');
 assert.deepEqual(point('kind',{signs,kind:'building'}),['shop','roof']);
 assert.deepEqual(point('origin',{signs,origin:'generated'}),ordered);
 assert.equal(point('edge',{signs},428,313)[0],'shop');
 assert(!point('outside x',{signs},428.001,300).includes('shop'));
 assert(!point('outside y',{signs},400,313.001).includes('shop'));
 const added={...areas[0],id:'preview-only'};
 const review={plan:{...plan,areas:[added,...areas.slice(1)]}};
 assert.deepEqual(point('transient',{review}),ordered.slice(1));
 assert.deepEqual(point('dismiss',{}),ordered);
 return reports;
}
module.exports={priority};
