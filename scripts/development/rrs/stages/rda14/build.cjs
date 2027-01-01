const fs=require('fs'),assert=require('assert/strict')
let html=fs.readFileSync('MappoStudio-RDA-13B.html','utf8')
function patch(a,b){assert.equal(html.split(a).length,2,a);html=html.replace(a,()=>b)}
patch('function drawVerge(c,items,{camera,width,height}){',`// Use the owner's row and kind so camera moves, translation, rotation and
// slider changes leave each decoration's relative strength unchanged.
function automaticGround(item){
 const key=item.parcelId+':'+item.index+':'+item.r.kind;
 let h=2166136261;
 for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 h=Math.imul(h^(h>>>15),0x846ca68b);
 const u=((h^(h>>>16))>>>0)/4294967296;
 return Math.round(vergeDensity*(.08+.82*u*u));
}
function drawVerge(c,items,{camera,width,height}){`)
patch('fraction=(o.r.groundDetail??vergeDensity)/100;', 'fraction=(o.r.groundDetail??automaticGround(o))/100;')
patch('const n=r.groundDetail??vergeDensity;', 'const n=r.groundDetail??automaticGround(selected);')
patch("r.groundDetail===undefined?'Map · '","r.groundDetail===undefined?'Auto · '")
patch('Use map setting</button>','Use automatic detail</button>')
patch('Adjust grass tufts, grit and soil around objects. Zero hides these details. Trees, ferns and decorations stay in place.', 'Scales automatic grass and soil detail. Each object gets a different amount. Individual slider overrides stay fixed.')
new Function(html.split('<script>(function(){')[1].split('nwMountPreview();')[0])()
fs.writeFileSync('MappoStudio-RDA-13C.html',html)
