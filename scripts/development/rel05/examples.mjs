// Static illustrations generated directly from accepted REL-05 meshes.
import {emptyLand} from './earth.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const box=(x,y,w,h)=>({x,y,w,h}),bounds=box(0,0,16,12);
const rise={op:'raise',area:box(2,1,12,10),amountMm:4000};
const peak={op:'raise',area:box(6,4,4,4),amountMm:4000};
const scenes=[
 ['Raise','A rounded hill rises four metres from level ground.',[rise]],
 ['Lower','A depression reaches three metres below the surrounding plain.',[{...rise,op:'lower',amountMm:3000}]],
 ['Flatten','The middle of the hill becomes a level three-metre terrace.',[rise,{op:'flatten',area:box(4,3,8,6),heightMm:3000}]],
 ['Blend','One smoothing pass softens a sharp peak. Its neighbours share the rise.',[peak,{op:'blend',area:box(3,1,10,10),strength:100}]],
 ['Cliff','An abrupt three-metre step preserves separate heights at the rim.',[{op:'cliff',area:box(4,2,8,8),deltaMm:3000}]],
 ['Ridge and valley','A long crest sits beside a narrow channel, two metres deep.',[{op:'ridge',area:box(2,1,6,10),deltaMm:3000},{op:'ridge',area:box(10,1,2,10),deltaMm:-2000}]]
];
const palette=[[37,80,110],[57,122,145],[116,167,166],[202,217,178],[158,186,121],[205,184,118],[206,144,85],[159,89,54]];
function color(z){
 const t=Math.max(0,Math.min(7,z+3)),i=Math.min(6,Math.floor(t));
 return 'rgb('+palette[i].map((a,k)=>Math.round(a+(palette[i+1][k]-a)*(t-i))).join(',')+')';
}
function line(v){
 const points=[];
 for(let x=0;x<16;x++){
  const f=v.faces[(16*6+x)*2];
  for(const [u,,z] of f.vertices.slice(0,2))points.push((u*20)+','+(345-z*18));
 }
 return points.join(' ');
}
function panel([title,description,ops],i){
 const m=emptyLand({bounds,entities:[]});
 let before;
 for(const q of ops){
  before=m.current();
  const p=m.preview(q);
  assert.deepEqual(m.apply(p).faces,p.view.faces);
 }
 const after=m.current();
 const tiles=after.faces.map(({vertices:v})=>{
  const fill=color(v.reduce((n,p)=>n+p[2],0)/3);
  return '<polygon points="'+v.map(([x,y])=>[x*20,y*20].join(',')).join(' ')+'" fill="'+fill+'" stroke="'+fill+'" stroke-width=".55"/>';
 }).join('');
 assert.deepEqual(m.undo().faces,before.faces);assert.deepEqual(m.redo().faces,after.faces);
 return `<article><h2><b>0${i+1}</b>${title}</h2><p>${description}</p>
 <svg viewBox="-1 -1 360 413" role="img" aria-label="${title} map above its west to east elevation profile">
 ${tiles}<path d="M0 120H320" stroke="#183537" stroke-dasharray="5 4" stroke-width="1.5"/>
 <text x="328" y="124">E</text>
 ${[4,2,0,-2,-3].map(z=>'<path d="M0 '+(345-z*18)+'H320" stroke="#d9d9ce"/><text x="327" y="'+(349-z*18)+'">'+z+' m</text>').join('')}
 <polyline points="${line(before)}" fill="none" stroke="#aa6c46" stroke-width="2.5" stroke-dasharray="5 4"/>
 <polyline points="${line(after)}" fill="none" stroke="#153e39" stroke-width="2.5"/>
 </svg></article>`;
}
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MappoStudio · REL-05 terrain examples</title>
<style>*{box-sizing:border-box}body{margin:auto;padding:4vw;max-width:1400px;background:#f4f2e9;color:#143833;font:16px/1.45 system-ui}header{max-width:820px;margin-bottom:30px}small,b{font:700 13px monospace;letter-spacing:.09em;color:#956042}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.1}h1{font-size:clamp(36px,5vw,68px);margin:16px 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:18px}article{background:#fffef8;padding:22px;border:1px solid #d9d9ce;border-radius:12px}h2{margin:0;font-size:27px}b{margin-right:12px}article p{min-height:4.5em;font-size:15px;color:#47605a}svg{width:100%;font:11px system-ui;fill:#405a54}i{display:inline-block;width:27px;vertical-align:middle;margin-right:7px;border-top:3px dashed #aa6c46}i:last-of-type{border-top:3px solid #153e39;margin-left:20px}footer{margin-top:22px;font-size:14px}</style>
<header><small>MAPPOSTUDIO / REL-05 / EMPTY GROUND</small><h1>Six ways to shape terrain</h1>
Each map covers 16 × 12 metres. Blue marks low ground, pale green marks zero and ochre marks high ground. The chart below each map follows the dashed line from west to east.
<p><i></i>Before the last edit<i></i>After</p></header>
<main>${scenes.map(panel).join('')}</main>
<footer>Calculated from the experimental terrain mesh. Colours show the average height of each triangle. Profiles use the actual edge heights. Each example passed preview, apply, undo and redo checks.</footer></html>`;
writeFileSync(process.argv[2],html);
