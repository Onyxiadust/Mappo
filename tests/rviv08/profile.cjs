// In-memory diagnostics only, independent of every scored observation.
const {input,read,sha,make,cuts,assert,workspace}=require('./common.cjs');
const [file,side,n='4',...maps]=process.argv.slice(2);
const pin=input(file,side).sha256;
const {prefix,suffix}=cuts(file,side);
let traces,enabled=false,base;
const t=()=>performance.now();
function clock(name,fn){
 if(!enabled)return fn();
 const start=t();
 try{return fn()}finally{traces[name]=(traces[name]||0)+t()-start}
}
function count(k,n){if(enabled)traces[k]=(traces[k]||0)+n}
function peak(k,n){if(enabled)traces[k]=Math.max(traces[k]||0,n)}
function snap(){
 if(!enabled)return;
 const m=process.memoryUsage();
 peak('heapAboveStart',m.heapUsed-base.heapUsed);peak('arraysAboveStart',m.arrayBuffers-base.arrayBuffers);
}
class Encoder extends TextEncoder{
 encode(s){const b=clock('utf8',()=>super.encode(s));count('encodes',1);count('encodedBuffers',b.length);peak('largestEncodedBuffer',b.length);return b}
 encodeInto(s,b){const r=clock('utf8',()=>super.encodeInto(s,b));count('into',r.written);return r}
}
const names=['nwArchiveEnvelope','nwValidateCanvas','nwValidateRelationships','nwCanonicalArchiveSections','nwArchiveCanonicalProject','nwArchiveWrite','nwEncodeNativeDocument','nwCanonicalWorldBytes','nwWriteNativeSave'];
const probe=names.map(k=>'if(typeof '+k+'==="function"){const orig='+k+';'+k+'=function(...args){return clock("'+k+'",()=>orig(...args))}}').join('\n');
let src=prefix;
function hook(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,b)}
hook("const text=parts.join('');","peak('pending',parts.length);count('parts',parts.length);snap();const text=clock('join',()=>parts.join(''));snap();");
if(side==='B'){
 hook("scratch??=new Uint8Array(32768);","if(!scratch){scratch=new Uint8Array(32768);record('scratch',scratch.length);}");
 hook("at+=read;offset+=written;","record('checked',written);at+=read;offset+=written;");
 hook("blocks.push(pending.join(''));","peak('pending',pending.length);blocks.push(pending.join(''));");
 hook("const bytes=textOnly?null:new Uint8Array(size);","record('parts',count);record('blocks',blocks.length);snap();const bytes=textOnly?null:new Uint8Array(size);");
 hook("return textOnly?blocks.join(''):bytes;","snap();return textOnly?clock('join',()=>blocks.join('')):bytes;");
 hook("if(save)return save.finish(size);","if(save)return clock('finish',()=>save.finish(size));");
}
hook("  write(root,0);","  clock('emit',()=>write(root,0));");
const api=new Function('TextEncoder','clock','count','record','peak','snap',src+probe+'return {nwCreateEditorHost};'+suffix)(Encoder,clock,count,count,peak,snap);
for(const map of maps.length?maps:['Small','Aurelis','Crownreach']){
 const host=make(api);host.open(read(map));const rev=host.view().revision;
 const ref=host.save(workspace);
 for(const mode of ['bytes','text'])for(let i=0;i<+n;i++){
  global.gc();base=process.memoryUsage();traces={};enabled=true;
  const result=clock('save',()=>{
   if(mode==='text'&&side==='B')return host.saveText(workspace);
   const bytes=host.save(workspace);snap();
   return mode==='bytes'?bytes:clock('handoff',()=>new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  });
  snap();enabled=false;
  assert.equal(sha(ref),sha(result));assert.equal(host.view().revision,rev);
  const allocated=(traces.encodedBuffers||0)+(traces.scratch||0)+(traces.into||0)-(traces.checked||0);
  console.log(JSON.stringify({pin,map,mode,i,side,rev,size:ref.length,digest:sha(ref),allocated,decodedInput:mode==='text'&&side==='A'?ref.length:0,...traces}));
 }
}
