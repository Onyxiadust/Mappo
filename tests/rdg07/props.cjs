// node --expose-internals tests/rdg07/props.cjs HTML SHA256
// Exercise the real source selection, projected survey and transactions.
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+`return {yardModel,yardUpdate,yardTransaction,freeYard,nwCreateEditorHost,
 nwScatterPresentation,nwValidateCanvas,markAutoDecoration,projectDecorationEdits,
 itemGroundDetail,styledDecoration,makeLine,joinedRows};`+suffix)();
const {freeYard}=api;
const fixed=()=> '2026-12-25T00:00:00.000Z';
function open(bytes){
 const h=api.nwCreateEditorHost({now:fixed});
 h.open(bytes);
 return h;
}
function read(h){
 const view=h.view(),{project,canvas,scatter,palette}=view.document;
 const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
 const frame=api.yardModel(view.plan,project,scatter,instances,canvas);
 const lot=frame.lots.get(freeYard),manual=canvas.decorations?.length??0;
 const count=api.nwValidateCanvas(canvas,project,undefined,palette,scatter).summary.combinedRecords;
 const items=frame.items.filter(i=>i.parcelId===freeYard).sort((a,b)=>a.index-b.index);
 const shade=items.map(i=>api.itemGroundDetail(i));
 return {view,canvas,frame,lot,manual,count,shade};
}
function apply(h,state){
 const view=h.view(),r=h.previewCanvasAppearance({expectedRevision:view.revision,text:JSON.stringify(state)});
 assert.equal(h.view(),view);
 assert.deepEqual(r.appearance.changedScopes,['decorations']);
 h.applyMove(r,[]);
}
function edit(h,current,index,action,update){
 const {view,lot}=current,rows=lot.rows.slice();
 if(action==='delete')rows.splice(index,1);
 else if(action==='copy'||action==='add')rows.push(update);
 else rows[index]=update;
 const r=api.yardTransaction(view,freeYard,lot,rows,action,index);
 assert(!r.error,r.error);
 assert.equal(h.view(),view);
 apply(h,r.state);
 return read(h);
}
const path=join(__dirname,'../rrs/fixtures/Fernford-RDA-20.mappo.json');
const fixture=opened(path);
assert.equal(fixture.sha256,'9b4839a1a06e85408f759d56f7c1ca04c756369208a23133a4fe1b9964e5bfb6');
const baseline=open(fixture.bytes).save();
test('saved and generated copies coexist, repeated edits replace one row and preserve every neighbour',()=>{
 const h=open(baseline),a=read(h),i=a.manual,first=a.lot.rows[i];
 assert(a.lot.rows.length-i>75);
 const sources=a.lot.origins.slice(i).map(r=>r.source);
 assert.equal(new Set(sources).size,sources.length);
 assert(sources.every(s=>/^v1:[a-z]+:[A-Za-z0-9:._+-]+$/.test(s)));
 const changed={...first,x:first.x+.125};
 const b=edit(h,a,i,'edit',changed);
 assert.equal(b.count,a.count+1);
 assert.deepEqual(b.canvas.decorations,a.canvas.decorations);
 assert.deepEqual(b.lot.rows,a.lot.rows.with(i,changed));
 assert.deepEqual(b.shade,a.shade);
 const rotated={...changed,turn:33,scale:1.05};
 const c=edit(h,b,i,'edit',rotated);
 assert.equal(c.count,b.count);
 assert.deepEqual(c.lot.rows,a.lot.rows.with(i,rotated));
 const copied={...rotated,x:rotated.x+3};
 const d=edit(h,c,i,'copy',copied);
 assert.equal(d.count,c.count+1);
 assert.deepEqual(d.lot.rows.toSpliced(i,1),c.lot.rows);
 assert.deepEqual(d.shade.toSpliced(i,1),c.shade);
 assert.deepEqual(d.canvas.decorations.at(-1),{...copied,independent:true});
 const again=open(h.save()),e=read(again);
 assert.deepEqual(e.lot.rows,d.lot.rows);
 assert.deepEqual(e.lot.origins[i+1],a.lot.origins[i]);
 const f=edit(again,e,i+1,'delete');
 assert.equal(f.count,d.count);
 assert.deepEqual(f.shade,e.shade.toSpliced(i+1,1));
 assert.deepEqual(f.lot.rows,e.lot.rows.toSpliced(i+1,1));
 assert.deepEqual(f.canvas.decorationEdits,[a.lot.origins[i]]);
 const saved=again.save();
 again.undo();assert.deepEqual(read(again).canvas,e.canvas);
 again.redo();assert.equal(sha(again.save()),sha(saved));
 assert.deepEqual(read(open(saved)).lot.rows,f.lot.rows);
});
test('a moved item survives dormant density, a hidden one stays cleared, restoring density returns the same scene',()=>{
 const h=open(baseline),a=read(h),i=a.manual;
 const b=edit(h,a,i,'delete');
 const moved={...b.lot.rows[i],y:b.lot.rows[i].y+1};
 const c=edit(h,b,i,'edit',moved);
 assert.equal(c.count,a.count+2);
 apply(h,{...c.canvas,decorationDensity:0});
 const off=open(h.save()),d=read(off);
 assert.deepEqual(d.lot.rows,[...a.canvas.decorations,moved]);
 assert.equal(d.count,c.count);
 apply(off,{...d.canvas,decorationDensity:a.canvas.decorationDensity});
 const restored=read(open(off.save()));
 assert.deepEqual(restored.lot.rows,c.lot.rows);
 assert.deepEqual(restored.lot.origins,c.lot.origins);
});
test('adding, moving and deleting a manual item leaves the live survey intact',()=>{
 const h=open(baseline),a=read(h);
 const bench=api.styledDecoration('bench',0,0,0,0);
 const b=edit(h,a,a.lot.rows.length,'add',bench);
 assert.equal(b.count,a.count+1);
 const c=edit(h,b,a.manual,'edit',{...bench,x:3});
 assert.equal(c.count,b.count);
 assert.equal(c.canvas.decorationEdits,undefined);
 assert.deepEqual(c.lot.rows.toSpliced(a.manual,1),a.lot.rows);
 const d=edit(h,c,a.manual,'delete');
 assert.deepEqual(d.canvas,a.canvas);
 assert.deepEqual(d.lot.rows,a.lot.rows);
});
test('an explicit historical snapshot remains authoritative, and parcel rows keep their own anchors',()=>{
 const h=open(baseline),a=read(h);
 const [id,lot]=[...a.frame.lots].find(([k,v])=>k!==freeYard&&v.rows.length);
 const r=api.yardTransaction(a.view,id,lot,lot.rows.slice(1),'delete',0);
 assert.deepEqual(r.state.objects.find(o=>o.targetId===id).settings.yard,lot.rows.slice(1));
 assert.deepEqual(r.state.decorations,a.canvas.decorations);
 assert(!r.state.decorationEdits&&!r.state.landscapeEdited);
 apply(h,api.yardUpdate(a.view,freeYard,a.lot.rows));
 const reopened=open(h.save()),b=read(reopened);
 assert(b.canvas.landscapeEdited);
 assert.deepEqual(b.lot.rows,a.lot.rows);
 const c=edit(reopened,b,a.manual,'delete');
 assert.equal(c.count,b.count-1);
 assert(c.canvas.landscapeEdited&&!c.canvas.decorationEdits);
 assert.deepEqual(read(open(reopened.save())).lot.rows,b.lot.rows.toSpliced(a.manual,1));
});
test('a reordered survey resolves by source and original site. Conflicting slots fail closed',()=>{
 const bench=x=>api.markAutoDecoration(api.styledDecoration('bench',x,0,0,0),'street','road',x);
 const original=bench(1),neighbor=bench(2),changed={...original,x:4};
 const frame=(rows,edits)=>{const lot={};api.projectDecorationEdits(lot,[],rows,edits,'world:af1234567800',0);return lot};
 const start=frame([original,neighbor]);
 const edits=[{...start.origins[0],replacement:changed}];
 assert.deepEqual(frame([neighbor,original],edits).rows,[neighbor,changed]);
 const other=api.markAutoDecoration({...original,x:100},'street','road',1);
 const conflict=frame([other],edits);
 assert.deepEqual(conflict.rows,[other,changed]);
 assert.equal(conflict.origins[0],null);
 const view={document:{canvas:{decorationDensity:70,decorationEdits:edits}}};
 assert(api.yardTransaction(view,freeYard,conflict,[changed],'delete',0).error);
 const duplicate=frame([original,other]);
 assert.deepEqual(duplicate.origins,[null,null]);
 assert.deepEqual(frame([other],[start.origins[0]]).rows,[other]);
});
test('a joined line changes the contacted source and the new line only',()=>{
 const anchor={x:0,y:0},line=pts=>api.makeLine('rail',pts.map(([x,y])=>({x,y})),false,anchor,{variant:0});
 const rail=line([[0,0],[12,0]]),added=line([[6,0],[6,5]]);
 assert(rail&&added);
 const lot={anchor,rows:[rail],origins:[{source:'v1:farm:1:rail',origin:'a'.repeat(32)}]};
 const rows=api.joinedRows(lot,freeYard,[rail],1,added);
 const view={document:{canvas:{decorationDensity:70}}};
 const {state}=api.yardTransaction(view,freeYard,lot,[...rows,added],'add',1);
 assert.equal(state.decorations.length,1);
 assert.equal(state.decorationEdits.length,1);
 assert.equal(state.decorationEdits[0].replacement.points.length,3);
 assert.equal(rail.points.length,2);
});
