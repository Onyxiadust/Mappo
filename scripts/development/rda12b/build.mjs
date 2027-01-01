import {html as previous} from '../rda12a/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const placementTags=decorationCatalog();',`const residentialKinds='pear cherry spruce birch hazel lavender daisy rose firewood well cart dining picnic chair stool barrow toolrack oven coop kennel privy rug hideframe fishnet'.split(' ');
const placementTags=decorationCatalog();`);
patch(" enable('fountain','square');"," enable(residentialKinds.join(' '),'parcel');\n enable('fountain','square');");
patch("add('firewood','domestic rural storage'","add('firewood','domestic rural'");
patch("add('barrow toolrack','domestic agricultural'","add('barrow toolrack','domestic rural'");
patch("add('chair stool','residential domestic','cluster','dining picnic');","add('chair stool','residential domestic','cluster','dining picnic oven raised herb');");
patch("add('fishrack fishnet','fishing shore commercial','shoreline');","add('fishrack','fishing shore commercial','shoreline');\n add('fishnet','fishing shore domestic commercial','shoreline');");
patch('const decorProfiles={',`const decorProfiles={
 fisher:['fishing shore commercial domestic storage','royal ceremonial military religious'],
 tanner:['industrial rural storage','royal ceremonial military religious'],`);
patch("  ['workshop',/",`  ['fisher',/\\b(fisherman|fishery|fisher|fishmonger|fishing)\\b/i],
  ['tanner',/\\b(tanner|tannery|leatherworker)\\b/i],
  ['workshop',/`);
patch('const parcelKinds=',src('households')+'\nconst parcelKinds=');
patch("const occupied=[],placed=[],available=new Set(parcelKinds);",`const occupied=[],placed=[];
  const shore=obstacles.some(o=>o.water&&o.ps.some(poly=>!clear(anchor,poly.outer,18,true,null)));
  const {available,theme}=householdChoices(profile,roll,trees,shore);`);
patch("rim,buildingId:e.id,house:e.kind==='building'","rim,water:e.kind==='waterBody',buildingId:e.id,house:e.kind==='building'");
patch('const k=chooseDetail(available,profile,placed,roll);','const k=householdRank(available,profile,placed,roll,theme);');
patch("const limit=Math.ceil(rate*({farm:6,merchant:4,inn:4,smith:3,workshop:3}[profile.purpose]??2));","const limit=Math.ceil(rate*({farm:6,merchant:4,inn:4,smith:3,workshop:3,cottage:3,manor:4}[profile.purpose]??2));");
patch("   const w=lifeSizes[k][0]*r.scale,h=lifeSizes[k][1]*r.scale;",`   const flowers=blooms.includes(k);
   const spread=flowers?[.58,.78,.95][variant]:0;
   const length=flowers?1.4+roll('border-length')*1.3:0;
   if(yardTrees.has(k)&&k!=='apple')r.scale*=.84;
   const seat=k==='chair'||k==='stool';
   if(['dining','picnic','coop','cart','well','firewood'].includes(k))r.scale*=.88;
   const w=flowers?length+spread*1.33:lifeSizes[k][0]*r.scale,h=flowers?spread*1.33:lifeSizes[k][1]*r.scale;`);
patch('      if(companion)score+=',`      if(rule.site==='border')score+=depth*2;
      if(companion&&seat&&lineDistance(p,companion)>2.6)continue;
      if(companion)score+=`);
patch('   owners.get(lot.id).rows.push(r);',`   if(k==='chair'&&companion)r.turn=Math.atan2(companion.x-best.x,best.y-companion.y)*180/Math.PI||0;
   if(flowers){
    r.size=length;r.points=[{x:-length/2,y:0},{x:length/2,y:0}];
   }
   owners.get(lot.id).rows.push(r);`);
patch("  function put(k,p,a,v,scale=1){",`  function nearLanding(p){
   const box={left:p.x-32,right:p.x+32,bottom:p.y-32,top:p.y+32};
   let near=false;
   visit(box,key=>{
    for(const o of bins.get(key)??[])if((o.house||o.street)&&nwEstateNear(box,o.bounds)){near=true;break}
   });
   return near;
  }
  function put(k,p,a,v,scale=1){`);
patch("       put(variant<.3?'flotsam'",`       if(variant<.16&&style<.68&&nearLanding(mid))put('fishnet',at(1.6,4.9),a,seed%3);
       else put(variant<.3?'flotsam'`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const body=html.split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0];
 new Function(body)();
 writeFileSync(process.argv[2],html);
}
