// node --expose-internals tests/rco06/zoom-key.cjs editor.html editor-sha256 new-evidence.json
// Run on a verified local build only. Exercise the real camera, buffers and
// tile replay without predicting the implementation's choice of key format.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {Canvas,Path2D,ImageData,DOMMatrix,createCanvas}=require('@napi-rs/canvas');
const {opened,sha,reference,history,writeNew}=require('../rco01/common.cjs');
const {select}=require('./rv4-select.cjs');

assert.equal(process.argv.length,5);
const [file,expected,output]=process.argv.slice(2);
const input=opened(file);
assert.equal(input.sha256,expected,'Unexpected editor digest');
assert(expected!==reference&&!history().some(r=>r.sha256===expected),'Expected a direct build');
const fixture=opened(join(__dirname,'../rrs/fixtures/Hearthwick-RDA-19.mappo.json'));
assert.equal(fixture.sha256,'4947cc75531c0c30804f388b19f8c8f072a5275ddf23142683893558ee88929d');

const {prefix,suffix}=select(input).cuts;
const doc={hidden:true,createElement:()=>Object.assign(createCanvas(1,1),{ownerDocument:doc,setAttribute(){}})};
const api=new Function('document','Path2D','DOMMatrix','ImageData','OffscreenCanvas',
 prefix+'return {nwCreateEditorHost,nwPngScene,nwComposePresentation,nwCameraPresentation,nwAtlases};'+suffix
)(doc,Path2D,DOMMatrix,ImageData,Canvas);
function openScene(){
 const host=api.nwCreateEditorHost();
 host.open(new Uint8Array(fixture.bytes));
 return api.nwPngScene(host.view());
}
const scene=openScene(),width=396,height=274;
const ctx=Object.assign(createCanvas(width,height),{ownerDocument:doc}).getContext('2d');
const records=[];
function paint(label,camera,hit,world=scene){
 const frame=api.nwComposePresentation(world,{width,height,camera});
 const prior=api.nwAtlases.get(ctx),hits=prior?.hits??0,captures=prior?.captures??0;
 ctx.reset();
 api.nwCameraPresentation(ctx,frame,{});
 const atlas=api.nwAtlases.get(ctx);
 assert(atlas&&atlas.items.size>0&&atlas.scene===world,label+' atlas missing');
 assert.equal(atlas.hits,hits+Number(hit),label+' atlas hit count');
 assert.equal(atlas.captures,captures+Number(!hit),label+' full capture count');
 assert.equal(atlas.partial,0,label+' unexpected partial fill');
 const data=ctx.getImageData(0,0,width,height).data;
 assert(data.some((n,i)=>i%4===3&&n>0),label+' empty paint');
 const rgba=sha(data);
 records.push({label,camera,hits:atlas.hits,captures:atlas.captures,tiles:atlas.items.size,rgba});
 return {data,rgba};
}

// Repeated wheel sequences can finish a few floating-point steps apart.
const pose={x:102.1,y:56.3,zoom:3.063143087800897};
const cold=paint('cold',pose,false);
assert.equal(paint('exact',pose,true).rgba,cold.rgba);
for(const factor of [-8,8]){
 const zoom=pose.zoom*(1+factor*Number.EPSILON);
 assert.notEqual(zoom,pose.zoom);
 assert.equal(paint('roundoff '+factor,{...pose,zoom},true).rgba,cold.rgba);
}
// Moving right by eight backing pixels stays in the captured gutter.
// Compare every pixel shared with the first frame, including row edges.
const dx=8;
const pan=paint('integer pan',{...pose,x:pose.x+dx/pose.zoom},true);
for(let y=0;y<height;y++){
 const from=y*width*4,count=(width-dx)*4;
 assert(pan.data.subarray(from,from+count).every((v,i)=>v===cold.data[from+4*dx+i]),'Pan row '+y);
}
assert.notEqual(pan.rgba,cold.rgba);
assert.notEqual(paint('fractional pan',{...pose,x:pose.x+.25/pose.zoom},false).rgba,cold.rgba);
// Keep the projected origin fixed. Only the scale can distinguish this
// request from the original, so a phase-only key cannot pass.
const zoom=pose.zoom*1.01;
const changed={x:pose.x*pose.zoom/zoom,y:pose.y*pose.zoom/zoom,zoom};
for(const axis of ['x','y'])assert(Math.abs(changed[axis]*zoom-pose[axis]*pose.zoom)<1e-10);
assert.notEqual(paint('scale change',changed,false).rgba,cold.rgba);
assert.equal(paint('return',pose,true).rgba,cold.rgba);
const reopened=openScene();
assert.notStrictEqual(scene,reopened);
assert.equal(paint('new scene',pose,false,reopened).rgba,cold.rgba);
// Cascade detail switches above 1.25. Equal pixel phase and a few ulps
// of scale drift must never join images on opposite sides of that cutoff.
const cutoff={...pose,zoom:1.25};
paint('detail threshold',cutoff,false,reopened);
const above={...pose,zoom:cutoff.zoom*(1+8*Number.EPSILON)};
const upper=paint('across detail threshold',above,false,reopened);
assert.equal(paint('above threshold again',above,true,reopened).rgba,upper.rgba);
assert.equal(opened(input.path).sha256,expected);
assert.equal(opened(fixture.path).sha256,fixture.sha256);
writeNew(output,{passed:true,candidate:expected,fixture:fixture.sha256,width,height,records});
console.log('PASS atlas roundoff, exact pan pixels, fractional phase, scale and scene isolation');
