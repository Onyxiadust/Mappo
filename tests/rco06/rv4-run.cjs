// Invoked in a fresh child process per historical probe. Only replace the
// candidate's source selectors. Preserve original RDA-20 selectors and every
// assertion, canvas comparison, input sequence and timing model.
const fs=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const {compileFunction}=require('node:vm');
const {simple}=require('internal/deps/acorn/acorn-walk/dist/walk');
const {parseJS}=require('../rco01/common.cjs');
const {inventory,suite}=require('./rv4-select.cjs');
const name=process.argv[4];
assert(inventory().probes.includes(name));
const dir=join(suite,'rv4'),file=join(dir,name+'.cjs');
const source=fs.readFileSync(file,'utf8');
const selected=JSON.parse(fs.readFileSync(0,'utf8'));
let code=source;
function replace(before,after){
 assert.equal(code.split(before).length,2,name+' extractor '+before);
 code=code.replace(before,()=>after);
}
function binding(variable,value){
 const line=code.split('\n').filter(s=>s.trimStart().startsWith('const '+variable+'='));
 assert.equal(line.length,1,name+' '+variable);
 const start=line[0].indexOf('=')+1;
 replace(line[0],line[0].slice(0,start)+value);
}
const candidate='v===process.argv[3]';
function either(fragment,field){
 replace(fragment,'('+candidate+'?selected.'+field+':'+fragment+')');
}
switch(name){
 case 'spike-check':
  either("fragment(text(v),'function nwDrawTradeSigns(','// RT-04')",'signs');
  replace("fragment(text(process.argv[3]),'function nwCreateMapFrames(','function nwMapBacking(')",'selected.frames');
  break;
 case 'boundary-check': binding('slice','key=>selected.parts[key]');break;
 case 'travel-check':
  binding('extract','key=>selected.parts[key]');
  replace('source.slice(start,end)','selected.travel');
  if(selected.documentCopy){
   // Observe the real world and foreground blits in place of the old DOM
   // presenter callback. Keep all original geometry and model assertions.
   replace('presentLayer(i,x,y,scale,w,h,below){','copied(i,x,y,scale,w,h,below){');
   const render='api.show(c,{scene,view},{...opts,motion,...over})';
   replace(render,'if(over.copied)observeCopy(c,near,api.sheets.get(c).world,over.copied,()=>'+render+');else '+render);
  }
  break;
 case 'base-check':
  binding('code','selected.code');
  replace("html.includes('const r19LandCache=')",'selected.land');
  break;
 case 'atlas-check':case 'pan-check': binding('code','selected.code');break;
 case 'layer':
  binding('code','selected.code');
  replace("src.slice(src.indexOf('function nwPreviewCrop('),src.indexOf('function nwSlowPreviewMiss('))",'selected.crop');
  break;
 case 'check':
  either("fs.readFileSync(v,'utf8').split('<script>(function(){')[1].split('nwMountPreview();\\n})();')[0]",'prefix');
  either('src.slice(src.indexOf(a,start),src.indexOf(b,src.indexOf(a,start)))','parts[a]');
  replace("+'}}}')()","+'}}}'+("+candidate+"?selected.suffix:''))()");
  break;
 case 'cuts':
  binding('src','selected.prefix');
  replace("src+';return {nwDrawNative,nwCliffStores}'","src+';return {nwDrawNative,nwCliffStores}'+selected.suffix");
  break;
 case 'labels':
  either('s.slice(s.indexOf(from),s.indexOf(to,s.indexOf(from)))','parts[from]');
  either("s.slice(start,s.indexOf('// RT-04',start))",'signs');
  break;
 case 'overlay': either('s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))','parts[a]');break;
 case 'ground': either('src.slice(a,b+6)','country');break;
 case 'worker-check': either("s.slice(a,s.indexOf('\\n})();',a)+6)",'country');break;
 default: throw Error(name);
}
function assertions(text){
 const calls=[];
 simple(parseJS(text),{CallExpression(n){
  if(n.callee.name==='assert'||n.callee.object?.name==='assert')calls.push(text.slice(n.start,n.end));
 }});
 return calls;
}
function observeCopy(ctx,near,world,copied,draw){
 const images=[],original=ctx.drawImage;
 ctx.drawImage=function(...args){
  const {a,b,c,d,e,f}=this.getTransform();
  assert.deepEqual([a,b,c,d,e,f],[1,0,0,1,0,0]);
  images.push(args);
  return original.apply(this,args);
 };
 try{draw()}finally{ctx.drawImage=original}
 assert.equal(images.length,2);
 assert.equal(images[0][0],world.surface);
 const [image,left,top,width,height]=images[1];
 assert.equal(image,near.surface);
 const scale=width/near.w;
 assert.equal(scale,height/near.h);
 copied(near,-left/scale,-top/scale,scale,ctx.canvas.width,ctx.canvas.height,images[0][0]);
}
const before=assertions(source);
assert(before.length>0);
assert.deepEqual(assertions(code),before);
compileFunction(code,['require','__dirname','selected','observeCopy'],{filename:file})(require,dir,selected,observeCopy);
