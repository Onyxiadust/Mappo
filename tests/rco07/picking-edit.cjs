const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');

function edited(api,convert=null){
 const source=opened(join(__dirname,'../rrs/fixtures/Old-Trails-RDA-15A.mappo.json'));
 assert.equal(source.sha256,'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611');
 // Exercise the sealed editor on the same planted document. The current
 // editor must also reproduce it by opening the raw fixture twice.
 let input=new Uint8Array(source.bytes);
 if(convert){
  const h=convert.nwCreateEditorHost();
  h.open(input);
  input=h.save();
  assert.equal(JSON.parse(Buffer.from(input)).canvas.decorations.length,416);
 }
 const host=api.nwCreateEditorHost();
 host.open(input);
 const first=host.view(),building=first.plan.areas.find(a=>a.kind==='building');
 const {id}=building;
 const {x,y}=api.editorInspection(first,id).geometry.transform;
 const camera={x:x+2,y,zoom:40};
 const start={x,y},end={x:x+4,y};
 const panel=api.selectionPanel(host);
 panel.configure({camera});
 const points=[start,end].map(p=>panel.screen(p));
 const snapshot=()=>{
  const {savedAt,...doc}=JSON.parse(Buffer.from(host.save()).toString());
  return sha(JSON.stringify(doc));
 };
 const observations=[];
 function read(step,moved){
  const view=host.view(),plan=view.plan,revision=view.revision,stored=snapshot();
  const inspection=api.editorInspection(view,id);
  assert.deepEqual(inspection,api.nwInspectEntity(view.document.project,id));
  assert.equal(inspection.geometry.transform.x,moved?end.x:start.x);
  const area=plan.areas.find(a=>a.id===id);
  assert.strictEqual(api.handlePlan(plan,id).areas[0],area);
  const lookup=api.lookupForView(view);
  assert.strictEqual(lookup.byId.get(id).geometry,inspection.geometry);
  const sets=[];
  for(const [i,p] of [start,end].entries()){
   const scan=api.pick(plan,p,camera),subset=api.window(plan,p,camera.zoom);
   assert.deepEqual(api.pick(subset,p,camera),scan);
   const ordered=api.edge(plan,p,camera,new Set(lookup.byId.keys()),scan);
   assert.deepEqual(panel.hits(points[i]),ordered);
   assert.equal(ordered[0]?.id===id,i===Number(moved));
   sets.push(ordered.map(row=>row.id));
  }
  const cache=api.nwPickExtents.get(plan);
  assert(cache);
  // A queued move must use the accepted view at callback time. Moving
  // twice before dispatch leaves one job with the most recent point.
  panel.queue(points[1]);
  panel.queue(points[0]);
  assert.equal(panel.state().pending,1);
  let hover=panel.flush();
  assert.equal(hover.id,sets[0][0]);
  assert.equal(hover.count,sets[0].length);
  panel.queue(points[0]);
  assert.deepEqual(panel.flush(),hover,'Stationary hover requested a paint');
  panel.queue(points[1]);hover=panel.flush();
  assert.equal(hover.id,sets[1][0]);
  panel.queue(points[0]);panel.clear();
  assert.deepEqual(panel.flush(),{id:null,count:0,paints:hover.paints,pending:0,hint:''});
  assert.equal(host.view().revision,revision);
  assert.strictEqual(host.view(),view);
  assert.equal(snapshot(),stored);
  observations.push({step,revision,sets,stored});
  return {view,cache,lookup};
 }
 const before=read('accepted',false);
 const move=host.previewMove({targetId:id,dx:4,dy:0});
 panel.configure({review:move});
 assert(!panel.hits(points[0]).some(hit=>hit.id===id));
 assert.equal(panel.hits(points[1])[0].id,id);
 assert.strictEqual(host.view(),first);
 panel.configure({});
 assert.equal(panel.hits(points[0])[0].id,id);
 panel.queue(points[0]);
 host.applyMove(move,move.effects.map(e=>e.id));
 const current=host.view(),movedRevision=current.revision;
 assert(movedRevision>first.revision);
 assert.notStrictEqual(current.plan,first.plan);
 const next=panel.flush();
 assert.notEqual(next.id,id,'Queued hover retained pre-edit roof');
 assert.equal(host.view().revision,movedRevision);
 const after=read('move',true);
 assert.equal(next.id,observations.at(-1).sets[0][0]);
 assert.notStrictEqual(before.lookup,after.lookup);
 assert.notStrictEqual(before.cache,after.cache);
 assert.strictEqual(api.nwPickExtents.get(first.plan),before.cache);
 assert.equal(api.editorInspection(first,id).geometry.transform.x,x);
 panel.queue(points[1]);host.undo();
 assert.notEqual(panel.flush().id,id);
 read('undo',false);
 panel.queue(points[1]);host.redo();
 assert.equal(panel.flush().id,id);
 read('redo',true);
 const saved=host.save();
 host.open(input);
 read('original file',false);
 host.open(saved);read('moved file',true);
 for(const i of [2,3,4,5]){
  assert.deepEqual(observations[i].sets,observations[i%2].sets);
 }
 assert.equal(opened(source.path).sha256,source.sha256);
 return {id,observations};
}
module.exports={edited};
