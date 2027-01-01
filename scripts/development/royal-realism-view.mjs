// Build an offline visual comparator from censusBrowser's ten 960 × 640 JPEGs.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [dir,out]=process.argv.slice(2);
const data=name=>JSON.parse(readFileSync(new URL('../../docs/development/metrics/'+name+'.json',import.meta.url)));
const rows=data('royal-realism'),hashes=data('royal-realism-plates');
const images=Object.entries(hashes).map(([name,sha])=>{
 const file=readFileSync(resolve(dir,name));
 assert.equal(createHash('sha256').update(file).digest('hex'),sha,name);
 return [name,'data:image/jpeg;base64,'+file.toString('base64')];
});
assert.equal(images.length,10);
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Royal Survey · MappoStudio</title>
<style>
*{box-sizing:border-box}body{background:#f8f5eb;color:#163f36;font:16px/1.5 system-ui;margin:3vw auto;width:min(94%,1360px)}h1,h2{font:normal clamp(36px,5vw,72px)/1 Georgia;letter-spacing:-.04em;margin:20px 0}h2{font-size:32px}small{color:#955223;letter-spacing:.12em;font-weight:700}p{max-width:80ch}
section{display:grid;grid-template-columns:1fr 1fr;gap:12px}article{min-width:0}select,button{font:inherit;background:#174338;color:white;padding:.6em;border:0;border-radius:4px;cursor:pointer}select{width:100%}figure{overflow:hidden;margin:8px 0}img{width:100%;display:block}div{overflow:auto}table{width:100%;border-collapse:collapse;text-align:right;font-variant-numeric:tabular-nums}td,th{border-bottom:1px solid #b4c6b8;padding:9px}th:first-child,td:first-child{text-align:left}th{font-size:14px}tr:hover{background:#e7ecdc}label{display:inline-block;margin:6px 12px 12px 0}footer{margin-top:2em;border-top:1px solid;padding:16px 0}a{color:inherit}@media(max-width:730px){section{grid-template-columns:1fr}}
</style>
<small>MAPPOSTUDIO &nbsp; / &nbsp; ROYAL REALISM I &nbsp; / &nbsp; 6228AAD</small>
<h1>The Royal Survey</h1>
<p>Compare ten towns at the same scale. All have 72 buildings. Look at the ends of the linear road, then compare how the organic seeds shift development around their centers.</p>
<label>Shared zoom <input type="range" id="zoom" min="1" max="3" step=".1" value="1"></label>
<label>Horizontal focus <input type="range" id="x" value="50"></label>
<label>Vertical focus <input type="range" id="y" value="50"></label>
<button id="reset">Reset view</button>
<section><article><select aria-label="Left reference"></select><figure><img alt=""></figure></article>
<article><select aria-label="Right reference"></select><figure><img alt=""></figure></article></section>
<label>Compare a later render on the right <input type="file" accept="image/jpeg,image/png" id="candidate"></label>
<p id="status" role="status">Choose a matching 960 × 640 image named for its layout and seed, such as organic_0.jpg. The reference on the left follows the filename. Verify the camera and building count independently.</p>
<h2>288 towns · 32 seeds per row</h2>
<p>Each row summarizes its entire group, independent of the two maps above. Frontage estimates the share of both road edges covered by projected building widths. Tails measure street length past the last access on a terminal segment. A long approach can be intentional.</p>
<div><table><thead><tr><th>Layout</th><th>Buildings</th><th>Frontage</th><th>Tails</th><th>Road per building</th><th>Nearest entrance*</th><th>Nearest center</th><th>Matching neighbors</th></tr></thead><tbody></tbody></table></div>
<p>*Distance between building origins, a proxy for entrance spacing. Matching neighbors share a quantized local footprint on the same side of one road. The percentage pools neighboring pairs across seeds.</p>
<footer><a href="https://github.com/Onyxiadust/Mappo/commit/6228aad12563514294b27684b77eac47843ebca1">Census reference</a> · 21,824 buildings · 8,606 roads · Offline comparison, no uploads</footer>
<script>
const images=${JSON.stringify(images)},rows=${JSON.stringify(rows)};
const get=id=>document.getElementById(id),selects=[...document.querySelectorAll('select')],pics=[...document.querySelectorAll('img')];
let url=null,serial=0;
function release(){if(url)URL.revokeObjectURL(url);url=null;serial++}
selects.forEach((s,i)=>{
 images.forEach(([name],j)=>s.add(new Option(name.replace('_',' · seed ').replace('.jpg',''),j)));
 if(i===1){const option=new Option('Local candidate','local');option.disabled=true;s.add(option)}
 s.onchange=()=>{
  if(i===1){release();get('candidate').value='';get('status').textContent='Showing two reference towns.'}
  const [name,src]=images[s.selectedIndex];pics[i].alt=name;pics[i].src=src;
 };
 s.selectedIndex=images.findIndex(([n])=>n===(i?'linear_0.jpg':'organic_0.jpg'));s.onchange();
});
function update(){for(const p of pics){p.style.transformOrigin=get('x').value+'% '+get('y').value+'%';p.style.transform='scale('+get('zoom').value+')'}}
for(const id of ['zoom','x','y'])get(id).oninput=update;
get('reset').onclick=()=>{get('zoom').value=1;get('x').value=get('y').value=50;update()};
get('candidate').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const request=++serial;
 const i=images.findIndex(([name])=>name.replace('.jpg','')===file.name.replace(/\\.(jpe?g|png)$/i,''));
 if(i<0){get('status').textContent='Unknown reference name. Use layout_seed.jpg or layout_seed.png.';return}
 const tmp=URL.createObjectURL(file),test=new Image();test.src=tmp;
 try{await test.decode();if(test.width!==960||test.height!==640)throw Error()}catch{
  URL.revokeObjectURL(tmp);if(request===serial)get('status').textContent='Use a readable 960 × 640 render.';return
 }
 if(request!==serial){URL.revokeObjectURL(tmp);return}
 release();url=tmp;selects[0].selectedIndex=i;selects[0].onchange();selects[1].selectedIndex=images.length;
 pics[1].src=url;pics[1].alt='Candidate '+file.name;get('status').textContent='Right side · '+file.name+' · Check camera, seed and 72-building target before judging.';
};
for(const {pattern,target,means:m} of rows){
 const tr=document.querySelector('tbody').insertRow();
 for(const v of [pattern,target,m.frontagePct.toFixed(1)+'%',m.terminalPct.toFixed(1)+'%',m.roadPerBuildingM.toFixed(1)+' m',m.spacingM.toFixed(1)+' m',m.centerM.toFixed(1)+' m',(100*m.same/m.adjacent).toFixed(1)+'%'])tr.insertCell().textContent=v;
}
</script></html>`;
writeFileSync(out,page);
