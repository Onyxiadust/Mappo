// RDA-12D — Markets, merchants and trade goods.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(` for(const p of existing)occupy(p);
 // Fit a rotated footprint as a chain of overlapping discs. Each covers
 // one full slice including both corners, in the same axes as yardObject.
 function fitGroup(lot,homes,roll,vacant,obstacles){
  const profile=context.profile(lot,homes);
  const ring=lot.polygons[0].outer,anchor=owners.get(lot.id).anchor;
  const edges=ring.map((a,i)=>{
   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
`, ` for(const p of existing)occupy(p);
 // Fit a rotated footprint as a chain of overlapping discs. Each covers
 // one full slice including both corners, in the same axes as yardObject.
 function fitGroup(lot,homes,roll,vacant,obstacles,profile){
  const ring=lot.polygons[0].outer,anchor=owners.get(lot.id).anchor;
  const edges=ring.map((a,i)=>{
   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
`);
  replace(`  const occupied=[],placed=[];
  const shore=obstacles.some(o=>o.water&&o.ps.some(poly=>!clear(anchor,poly.outer,18,true,null)));
  const {available,theme}=householdChoices(profile,roll,trees,shore);
  const limit=Math.ceil(rate*({farm:6,merchant:4,inn:4,smith:3,workshop:3,cottage:3,manor:4}[profile.purpose]??2));
  while(placed.length<limit&&available.size){
   const k=householdRank(available,profile,placed,roll,theme);
   if(!k)break;
   available.delete(k);
   const rule=placementTags[k],companion=placed.find(p=>rule.near.includes(p.kind));
   const variant=Math.floor(roll('style-'+k)*(decorStyles[k]?.length??1));
   const r=styledDecoration(k,0,0,0,variant);
   r.scale*=k==='apple'?.86:k==='stall'?.84:k==='cropbed'?.81:1;
   const flowers=blooms.includes(k);
`, `  const occupied=[],placed=[];
  const shore=obstacles.some(o=>o.water&&o.ps.some(poly=>!clear(anchor,poly.outer,18,true,null)));
  const {available,theme}=householdChoices(profile,roll,trees,shore);
  const limit=Math.ceil(rate*({farm:6,merchant:4,warehouse:4,bakery:4,fisher:4,inn:4,smith:3,workshop:3,cottage:3,manor:4}[profile.purpose]??2));
  while(placed.length<limit&&available.size){
   const k=householdRank(available,profile,placed,roll,theme);
   if(!k)break;
   available.delete(k);
   const rule=placementTags[k],companion=placed.find(p=>rule.near.includes(p.kind));
   const variant=k==='stall'&&profile.purpose==='bakery'?2:Math.floor(roll('style-'+k)*(decorStyles[k]?.length??1));
   const r=styledDecoration(k,0,0,0,variant);
   r.scale*=k==='apple'?.86:k==='stall'?.84:k==='cropbed'?.81:1;
   const flowers=blooms.includes(k);
`);
  replace(`   if(yardTrees.has(k)&&k!=='apple')r.scale*=.84;
   const seat=k==='chair'||k==='stool';
   if(['dining','picnic','coop','cart','well','firewood'].includes(k))r.scale*=.88;
   const w=flowers?length+spread*1.33:lifeSizes[k][0]*r.scale,h=flowers?spread*1.33:lifeSizes[k][1]*r.scale;
   const n=Math.ceil(w/.65),radius=Math.hypot(w/n,h)/2+.09;
   let best=null;
   for(const {a,u,v,len,i} of edges){
`, `   if(yardTrees.has(k)&&k!=='apple')r.scale*=.84;
   const seat=k==='chair'||k==='stool';
   if(['dining','picnic','coop','cart','well','firewood'].includes(k))r.scale*=.88;
   const cargo=theme.cargo&&!theme.single.has(k)&&rate>=.4&&(k==='crate'||k==='cask');
   const span=cargo?lifeSizes[k][0]*(rate>.75?2.5:1.28):0;
   if(cargo){
    r.closed=false;r.size=span;r.points=[{x:-span/2,y:0},{x:span/2,y:0}];
   }
   const w=flowers?length+spread*1.33:(span+lifeSizes[k][0])*r.scale,h=flowers?spread*1.33:lifeSizes[k][1]*r.scale;
   const n=Math.ceil(w/.65),radius=Math.hypot(w/n,h)/2+.09;
   let best=null;
   for(const {a,u,v,len,i} of edges){
`);
  replace(`      for(let j=0;j<wall.length;j++)gap=Math.min(gap,nwEstateDistance(p,wall[j],wall[(j+1)%wall.length]));
      let score=bias+decorationSiteScore(rule.site,front,gap,d,len,depth);
      if(rule.site==='border')score+=depth*2;
      if(companion&&seat&&lineDistance(p,companion)>2.6)continue;
      if(companion)score+=lineDistance(p,companion)*1.8+3*(1-Math.abs(u*companion.u+v*companion.v));
      if(rule.site==='shade'&&trees.length)score+=Math.min(...trees.map(o=>lineDistance(p,o.center)));
`, `      for(let j=0;j<wall.length;j++)gap=Math.min(gap,nwEstateDistance(p,wall[j],wall[(j+1)%wall.length]));
      let score=bias+decorationSiteScore(rule.site,front,gap,d,len,depth);
      if(rule.site==='border')score+=depth*2;
      if(theme.cargo&&cargo)score+=depth+Math.min(d,len-d)*.2;
      if(k==='merchant'||k==='stall'&&theme.lead){
       // Prefer a selling position on the road side, clear of the approach.
       const roads=obstacles.filter(o=>o.street);
       let near=Infinity;
       for(const road of roads)for(let j=1;j<road.line.length;j++)near=Math.min(near,nwEstateDistance(p,road.line[j-1],road.line[j]));
       if(Number.isFinite(near))score+=near*2;
      }
      if(companion&&seat&&lineDistance(p,companion)>2.6)continue;
      if(companion)score+=lineDistance(p,companion)*1.8+3*(1-Math.abs(u*companion.u+v*companion.v));
      if(rule.site==='shade'&&trees.length)score+=Math.min(...trees.map(o=>lineDistance(p,o.center)));
`);
  replace(`     }
    }
   }
   if(!best)continue;
   r.x=best.x-anchor.x||0;r.y=best.y-anchor.y||0;
   r.turn=Math.atan2(best.v,best.u)*180/Math.PI||0;
   if(k==='chair'&&companion)r.turn=Math.atan2(companion.x-best.x,best.y-companion.y)*180/Math.PI||0;
`, `     }
    }
   }
   if(!best){
    if(cargo){theme.single.add(k);available.add(k)}
    continue;
   }
   r.x=best.x-anchor.x||0;r.y=best.y-anchor.y||0;
   r.turn=Math.atan2(best.v,best.u)*180/Math.PI||0;
   if(k==='chair'&&companion)r.turn=Math.atan2(companion.x-best.x,best.y-companion.y)*180/Math.PI||0;
`);
  replace(`       };
       const focus=['fountain','townwell','inlay'][theme];
       if(!place(focus,0,0,theme,.91))continue;
       if(theme===0){
        place('stall',-2.53,4.12,seed%3,.88);
        place('stall',2.53,4.12,(seed+1)%3,.88);
        if(rate>.5){place('crate',5.06,2.35,1);place('cask',-5.04,2.35)}
       }else if(theme===1){
        place('trough',-3.85,1.7,0,1,Math.PI/2);
`, `       };
       const focus=['fountain','townwell','inlay'][theme];
       if(!place(focus,0,0,theme,.91))continue;
       let cartPlaced=false;
       if(theme===0){
        const marketStyle=Math.floor(roll('wares')*3);
        const left=place('stall',-2.53,4.12,marketStyle,.88);
        const right=place('stall',2.53,4.12,(marketStyle+1)%3,.88);
        if((left||right)&&rate>.43){
         cartPlaced=place('merchant',3.95,-2.1,marketStyle%2,.84,Math.PI/2);
         // Reserve the entire string, including the pennant tips and posts.
         if(rate>.55&&rows.length<limit&&placementTags.bunting.mode==='square'){
          const center=at(0,7.56),samples=[];
          for(let i=-6;i<=6;i++)samples.push({...at(i*.55,7.56),radius:1.07});
          if(samples.every(p=>safe(p,p.radius)&&clear(p,land[0].outer,p.radius,true,true)&&land[0].holes.every(h=>clear(p,h,p.radius,true)))){
           const flags=styledDecoration('bunting',center.x,center.y,facing(theta)*180/Math.PI,marketStyle);
           flags.size=6.6;flags.points=[{x:-3.3,y:0},{x:3.3,y:0}];
           rows.push(flags);samples.forEach(occupy);
          }
         }
        }

        if(rate>.5){place('crate',5.06,2.35,1);place('cask',-5.04,2.35)}
       }else if(theme===1){
        place('trough',-3.85,1.7,0,1,Math.PI/2);
`);
  replace(`        for(const x of [-3,3])place('urn',x,4.1);
        if(rate>.4)place('notice',4,0,0,1,-Math.PI/2);
       }
       if(rate>.45&&theme!==1)for(const x of [-3.65,3.65])place('bench',x,-2.35,theme?1:0,1,Math.PI);
       if(rate>.35)for(const x of [-5,5])place('lantern',x,-5.3,seed%4,.87,-Math.PI/2);
       if(rate>.55)for(const x of [-2.15,2.15])place('bollard',x,-5.95,seed%3);
       found=true;break;
`, `        for(const x of [-3,3])place('urn',x,4.1);
        if(rate>.4)place('notice',4,0,0,1,-Math.PI/2);
       }
       if(rate>.45&&theme!==1)for(const x of [-3.65,3.65])if(theme!==0||x<0||!cartPlaced)place('bench',x,-2.35,theme?1:0,1,Math.PI);
       if(rate>.35)for(const x of [-5,5])place('lantern',x,-5.3,seed%4,.87,-Math.PI/2);
       if(rate>.55)for(const x of [-2.15,2.15])place('bollard',x,-5.95,seed%3);
       found=true;break;
`);
  replace(`  const roll=k=>nwDiversityWord(seed,'parcels','yard',String(k))/4294967296;
  const density=roll('density'),decorate=gardens&&roll('bloom')<.58;
  if(rate&&(owners.get(lot.id)?.saved||roll('populate')>Math.min(1,rate*1.55)))continue;
  if(boundary==='life'?owners.get(lot.id)?.saved:boundary?roll("enclose")>.68:density<.35&&!decorate)continue;
  const nearby=new Set(large);
  if(!visit(box,key=>{for(const item of bins.get(key)??[])nearby.add(item)}))continue;
  const obstacles=[...nearby].filter(o=>nwEstateNear(box,o.bounds));
`, `  const roll=k=>nwDiversityWord(seed,'parcels','yard',String(k))/4294967296;
  const density=roll('density'),decorate=gardens&&roll('bloom')<.58;
  if(rate&&(owners.get(lot.id)?.saved||roll('populate')>Math.min(1,rate*1.55)))continue;
  if(boundary==='life'?owners.get(lot.id)?.saved:boundary?boundary===true&&roll("enclose")>.68:density<.35&&!decorate)continue;
  const nearby=new Set(large);
  if(!visit(box,key=>{for(const item of bins.get(key)??[])nearby.add(item)}))continue;
  const obstacles=[...nearby].filter(o=>nwEstateNear(box,o.bounds));
`);
  replace(`  if(boundary==='details'){
   const homes=obstacles.filter(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside');
   const home=homes[0];
   if(home)fitGroup(lot,homes,roll,vacant,obstacles);
   continue;
  }
  if(boundary==='life'){
`, `  if(boundary==='details'){
   const homes=obstacles.filter(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside');
   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||commercialRoles.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
  if(boundary==='life'){
`);
  replace(`   }
   continue;
  }
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`, `   }
   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`);
  replace(` enable('cropbed farmwagon apple bale grainbag stall crate cask bench urn raised herb rain fern mushrooms laundry','parcel');
 enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('lantern signpost bollard grate notice hitch trough','street');
 enable('leaflitter windfall shorestones cattails rushes flotsam outcrop scree','landscape');
 for(const [k,r] of Object.entries(catalog)){
`, ` enable('cropbed farmwagon apple bale grainbag stall crate cask bench urn raised herb rain fern mushrooms laundry','parcel');
 enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('bunting','square');
 enable('lantern signpost bollard grate notice hitch trough','street');
 enable('leaflitter windfall shorestones cattails rushes flotsam outcrop scree','landscape');
 for(const [k,r] of Object.entries(catalog)){
`);
  replace(`// A local profile grants eligibility. Regional and settlement preferences
// change relative odds but cannot grant eligibility or override a prohibition.
const decorProfiles={
 fisher:['fishing shore commercial domestic storage','royal ceremonial military religious'],
 tanner:['industrial rural storage','royal ceremonial military religious'],
 cottage:['residential domestic modest garden','royal military industrial religious market agricultural storage formal'],
`, `// A local profile grants eligibility. Regional and settlement preferences
// change relative odds but cannot grant eligibility or override a prohibition.
const decorProfiles={
 warehouse:['storage commercial','religious ceremonial military royal market domestic formal agricultural'],
 bakery:['commercial market domestic','religious military industrial agricultural'],
 fisher:['fishing shore commercial domestic storage','royal ceremonial military religious'],
 tanner:['industrial rural storage','royal ceremonial military religious'],
 cottage:['residential domestic modest garden','royal military industrial religious market agricultural storage formal'],
`);
  replace(`  ['smith',/\\b(smith|smithy|blacksmith|forge)\\b/i],
  ['farm',/\\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable)\\b/i],
  ['inn',/\\b(inn|tavern|hostel)\\b/i],
  ['merchant',/\\b(market|merchant|trader|counting room|warehouse|shop|exchange)\\b/i],
  ['fisher',/\\b(fisherman|fishery|fisher|fishmonger|fishing)\\b/i],
  ['tanner',/\\b(tanner|tannery|leatherworker)\\b/i],
  ['workshop',/\\b(workshop|mill|kiln|weaver|potter|charcoal|tannery)\\b/i],
`, `  ['smith',/\\b(smith|smithy|blacksmith|forge)\\b/i],
  ['farm',/\\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable)\\b/i],
  ['inn',/\\b(inn|tavern|hostel)\\b/i],
  ['warehouse',/\\b(warehouse|storehouse|depot)\\b/i],
  ['bakery',/\\b(baker|bakery|bakehouse)\\b/i],
  ['merchant',/\\b(market|merchant|trader|counting room|shop|exchange)\\b/i],
  ['fisher',/\\b(fisherman|fishery|fisher|fishmonger|fishing)\\b/i],
  ['tanner',/\\b(tanner|tannery|leatherworker)\\b/i],
  ['workshop',/\\b(workshop|mill|kiln|weaver|potter|charcoal|tannery)\\b/i],
`);
  replace(` return (1+score)*(placed.some(p=>rule.near.includes(p.kind))?4:1);
}
// Personal interests bias the draw. They do not override site constraints.
const householdThemes=[
 'pear cherry apple lavender rose daisy raised herb barrow toolrack',
 'laundry firewood coop kennel well rain privy oven',
`, ` return (1+score)*(placed.some(p=>rule.near.includes(p.kind))?4:1);
}
// Personal interests bias the draw. They do not override site constraints.
const commercialRoles=new Set(["warehouse","merchant","inn","bakery","fisher"]);
// A local trade narrows the catalog. The normal tag exclusions still apply.
function tradeChoices(profile,roll,shore){
 const select=(lead,keys,cargo=false)=>{
  const available=new Set(keys.split(' '));
  if(available.has('stall')&&lead==='merchant')available.delete('stall');
  if(lead==='stall')available.delete('merchant');
  const theme=new Set([lead]);
  theme.single=new Set();theme.lead=lead;theme.cargo=cargo;
  return {available,theme};
 };
 switch(profile.purpose){
  case 'warehouse':return select(roll('stock')<.55?'crate':'cask','crate cask cart',true);
  case 'merchant':return select(roll('counter')<.5?'merchant':'stall','merchant stall crate cask urn bench');
  case 'bakery':return select('oven','oven stall crate firewood bench');
  case 'inn':return select(roll('tables')<.55?'dining':'picnic','dining picnic cask bench chair stool urn herb');
  case 'fisher':return shore?select('fishrack','fishrack fishnet crate cask'):select('crate','crate cask bench');
 }
}

const householdThemes=[
 'pear cherry apple lavender rose daisy raised herb barrow toolrack',
 'laundry firewood coop kennel well rain privy oven',
`);
  replace(`function householdChoices(profile,roll,trees,shore){
 const theme=householdThemes[Math.floor(roll('household-theme')*householdThemes.length)];
 const available=new Set(parcelKinds);
 // Reserve specialised activities for appropriate trades or rural properties.
 if(!shore||!['cottage','merchant','inn','farm','fisher'].includes(profile.purpose))available.delete('fishnet');
 if(!['workshop','tanner','farm'].includes(profile.purpose))available.delete('hideframe');
`, `function householdChoices(profile,roll,trees,shore){
 const theme=householdThemes[Math.floor(roll('household-theme')*householdThemes.length)];
 const available=new Set(parcelKinds);
 const trade=tradeChoices(profile,roll,shore);
 if(trade)return trade;
 available.delete('merchant');available.delete('fishrack');
 // Reserve specialised activities for appropriate trades or rural properties.
 if(!shore||!['cottage','merchant','inn','farm','fisher'].includes(profile.purpose))available.delete('fishnet');
 if(!['workshop','tanner','farm'].includes(profile.purpose))available.delete('hideframe');
`);
  replace(`  let weight=placementWeight(rule,profile,placed);
  if(!weight)continue;
  if(theme.has(k))weight*=4;
  if(k==='chair'||k==='stool'){
   if(!paired||placed.some(o=>o.kind==='chair'||o.kind==='stool'))continue;
   weight*=2;
`, `  let weight=placementWeight(rule,profile,placed);
  if(!weight)continue;
  if(theme.has(k))weight*=4;
  if(theme.lead===k&&!placed.length)weight*=100;
  if(theme.cargo&&placed.length&&['crate','cask'].includes(k))weight*=6;
  if(k==='chair'||k==='stool'){
   if(!paired||placed.some(o=>o.kind==='chair'||o.kind==='stool'))continue;
   weight*=2;
`);
}
