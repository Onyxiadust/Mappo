import {html as previous} from '../rel16f4c/build.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
import {readFileSync} from 'node:fs';
const source=name=>readFileSync(new URL('./'+name+'.js',import.meta.url),'utf8');
patch('function decorRecord(kind,x=0,y=0,turn=0){',source('catalog')+'\nfunction decorRecord(kind,x=0,y=0,turn=0){');
patch("function decorThumb(doc,kind){\n const c=doc.createElement('canvas'),r=decorRecord(kind)",`function decorThumb(doc,kind,style=1){
 const c=doc.createElement('canvas'),r=styledDecoration(kind,0,0,0,style)`);
patch('const span=item.plant?r.size*(kind==="shrub"?3.25:2.5)', 'const span=item.plant?(kind==="shrub"?2.48:4.88)');
const start=html.indexOf(' let lastTab=0;',html.indexOf('function nwMountAddMenu('));
const end=html.indexOf(' function position(){',start);
assert(start>0&&end>start);
patch(html.slice(start,end),source('library')+'\n');
patch("  function start(kind){\n   if(layers.solo", "  function start(kind,choice=1){\n   if(layers.solo");
patch('tool={kind,turn:0,base:host.view()};','tool={kind,choice,style:decorPick(kind,choice),turn:0,base:host.view()};');
patch('const r=decorRecord(tool.kind,point.x-lot.anchor.x,point.y-lot.anchor.y,tool.turn);','const r=styledDecoration(tool.kind,point.x-lot.anchor.x,point.y-lot.anchor.y,tool.turn,tool.style);');
patch('tool={...prev,base:host.view()};note.hidden=false;', 'tool={...prev,style:decorPick(prev.kind,prev.choice,prev.style),base:host.view()};note.hidden=false;');
patch("    status(yardNames[r.kind]+' placed');", "    decorBook(doc).placed(r.kind);\n    status(yardNames[r.kind]+' placed');");
patch('nwMountAddMenu(doc,kind=>{','nwMountAddMenu(doc,(kind,choice)=>{');
patch('decorations.start(kind.slice(6));','decorations.start(kind.slice(6),choice);');
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
