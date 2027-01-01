// RDA-12F — Artisan yards and generated workshop labels.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(`     frontage.set(house,{parcel:s.parcelId,region:s.owner,street:s.road.id,center:s.center});
    const members=[main];
    if(design?.label){main.payload.label=design.label;labels.set(house,design.label);signs++;}
    if(civilization&&s.owner){
     const town=civilization[s.center-1],name=s.local.name;
     town.uses[name]=(town.uses[name]??0)+1;
`, `     frontage.set(house,{parcel:s.parcelId,region:s.owner,street:s.road.id,center:s.center});
    const members=[main];
    if(design?.label){main.payload.label=design.label;labels.set(house,design.label);signs++;}
    if(architecture.labels&&s.owner&&s.local?.name==='Workshop'&&!main.payload.label&&!design?.record?.trade&&!design?.civic&&!shape.wings?.length){
     const draw=nwDiversityWord(p.regionPlan.buildingSeed,'buildings','craft',String(s.index));
     if(draw%3===0){
      const name=['Carpenter','Weaver','Potter','Stonemason','Blacksmith'][Math.floor(draw/3)%5];
      main.payload.label=name;labels.set(house,name);signs++;
     }
    }
    if(civilization&&s.owner){
     const town=civilization[s.center-1],name=s.local.name;
     town.uses[name]=(town.uses[name]??0)+1;
`);
  replace(`   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  const access=pathsById.get(profile.access)?.points;
  const streets=access?[access]:obstacles.filter(o=>o.street).map(o=>o.line);
  const trees=obstacles.filter(o=>o.center?.appearance?.key==='oak');
`, `   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(craftPlans.has(profile.purpose)){
   fitCraft(profile,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  const access=pathsById.get(profile.access)?.points;
  const streets=access?[access]:obstacles.filter(o=>o.street).map(o=>o.line);
  const trees=obstacles.filter(o=>o.center?.appearance?.key==='oak');
`);
  replace(`   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||commercialRoles.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`, `   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`);
  replace(`   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`, `   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`);
  replace(` add('oreheap ingots','industrial metalworking storage','corner','hearthforge');
 add('logstack lumber','industrial timber storage','corner','sawbench');
 add('sawbench','industrial timber','backyard');
 add('cutstone grindstone','industrial','wall');
 add('loom','industrial textile','backyard');
 add('dyevat clothrack yarn','industrial textile','cluster','loom');
 add('kiln','industrial pottery','backyard');
`, ` add('oreheap ingots','industrial metalworking storage','corner','hearthforge');
 add('logstack lumber','industrial timber storage','corner','sawbench');
 add('sawbench','industrial timber','backyard');
 add('cutstone','industrial','wall');
 add('grindstone','industrial','cluster','cutstone');
 add('loom','industrial textile','backyard');
 add('dyevat clothrack yarn','industrial textile','cluster','loom');
 add('kiln','industrial pottery','backyard');
`);
  replace(` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
 enable('bunting','square');
 enable('lantern signpost bollard grate notice hitch trough','street');
`, ` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
 enable('bunting','square');
 enable('lantern signpost bollard grate notice hitch trough','street');
`);
  replace(`// A local profile grants eligibility. Regional and settlement preferences
// change relative odds but cannot grant eligibility or override a prohibition.
const decorProfiles={
 warehouse:['storage commercial','religious ceremonial military royal market domestic formal agricultural'],
 bakery:['commercial market domestic','religious military industrial agricultural'],
 fisher:['fishing shore commercial domestic storage','royal ceremonial military religious'],
`, `// A local profile grants eligibility. Regional and settlement preferences
// change relative odds but cannot grant eligibility or override a prohibition.
const decorProfiles={
 timber:['timber industrial storage','domestic formal market military agricultural'],
 textile:['textile industrial storage','domestic formal market military agricultural'],
 pottery:['pottery industrial storage','domestic formal market military agricultural'],
 masonry:['industrial storage','domestic formal market military agricultural'],
 warehouse:['storage commercial','religious ceremonial military royal market domestic formal agricultural'],
 bakery:['commercial market domestic','religious military industrial agricultural'],
 fisher:['fishing shore commercial domestic storage','royal ceremonial military religious'],
`);
  replace(` const rules=[
  ['castle',/\\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery)\\b/i],
  ['smith',/\\b(smith|smithy|blacksmith|forge)\\b/i],
  ['farm',/\\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable|vineyard|greenhouse|apiary|dairy|shepherd|paddock)\\b/i],
  ['inn',/\\b(inn|tavern|hostel)\\b/i],
`, ` const rules=[
  ['castle',/\\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery)\\b/i],
  ['timber',/\\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\\b/i],
  ['textile',/\\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\\b/i],
  ['pottery',/\\b(pottery|kiln|potter|ceramics)\\b/i],
  ['masonry',/\\b(mason|stonecutter|stoneworks|stonemason|masonry|quarry)\\b/i],
  ['smith',/\\b(smith|smithy|blacksmith|forge)\\b/i],
  ['farm',/\\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable|vineyard|greenhouse|apiary|dairy|shepherd|paddock)\\b/i],
  ['inn',/\\b(inn|tavern|hostel)\\b/i],
`);
  replace(`  ['merchant',/\\b(market|merchant|trader|counting room|shop|exchange)\\b/i],
  ['fisher',/\\b(fisherman|fishery|fisher|fishmonger|fishing)\\b/i],
  ['tanner',/\\b(tanner|tannery|leatherworker)\\b/i],
  ['workshop',/\\b(workshop|mill|kiln|weaver|potter|charcoal|tannery)\\b/i],
  ['manor',/\\b(manor|noble|villa|mansion)\\b/i],
  ['hall',/\\b(hall|guildhall|courthouse)\\b/i]
 ];
`, `  ['merchant',/\\b(market|merchant|trader|counting room|shop|exchange)\\b/i],
  ['fisher',/\\b(fisherman|fishery|fisher|fishmonger|fishing)\\b/i],
  ['tanner',/\\b(tanner|tannery|leatherworker)\\b/i],
  ['workshop',/\\b(workshop|mill|charcoal)\\b/i],
  ['manor',/\\b(manor|noble|villa|mansion)\\b/i],
  ['hall',/\\b(hall|guildhall|courthouse)\\b/i]
 ];
`);
  replace(` }
 const styles=new Map((appearance?.objects??[]).filter(o=>o.settings.character).map(o=>[o.targetId,o.settings]));
 const scoped=styles.size&&world?nwCharacterLayers(project,styles):new Map();
 const role=id=>decorPurpose(entities.get(id)?.payload?.label??'');
 for(const e of entities.values())if(e.kind==='building'){
  let id=parent.get(e.id);
  for(let i=0;id&&i<2;i++,id=parent.get(id)){
`, ` }
 const styles=new Map((appearance?.objects??[]).filter(o=>o.settings.character).map(o=>[o.targetId,o.settings]));
 const scoped=styles.size&&world?nwCharacterLayers(project,styles):new Map();
 const role=id=>{
  const label=entities.get(id)?.payload?.label??'';
  if(/^workshop$/i.test(label.trim())){
   const n=Number(id.split(':').at(-1))>>>0;
   return ['smith','timber','textile','masonry','pottery'][nwDiversityWord(n,'parcels','craft','specialty')%5];
  }
  return decorPurpose(label);
 };
 for(const e of entities.values())if(e.kind==='building'){
  let id=parent.get(e.id);
  for(let i=0;id&&i<2;i++,id=parent.get(id)){
`);
  replace(` return (1+score)*(placed.some(p=>rule.near.includes(p.kind))?4:1);
}
// Personal interests bias the draw. They do not override site constraints.
const commercialRoles=new Set(["warehouse","merchant","inn","bakery","fisher"]);
// A local trade narrows the catalog. The normal tag exclusions still apply.
function tradeChoices(profile,roll,shore){
`, ` return (1+score)*(placed.some(p=>rule.near.includes(p.kind))?4:1);
}
// Personal interests bias the draw. They do not override site constraints.
// Coordinates in metres around the main workstation, in parcel-edge axes.
// Companions may drop out independently when a smaller yard needs room.
const craftPlans=new Map([
 ['smith',[
  ['hearthforge',0,0],['anvil',2.22,0],['bellows',-2.02,0],['quench',0,2.07],
  ['hammer',2.28,1.24,.14],['tongs',2.22,-1.25,-.18],['oreheap',-2.14,1.87],['ingots',-1.97,-1.43]
 ]],
 ['timber',[['sawbench',0,0],['logstack',0,2.18],['lumber',0,-2.08]]],
 ['masonry',[['cutstone',0,0],['grindstone',2.24,0]]],
 ['textile',[['loom',0,0],['dyevat',2.39,0],['clothrack',0,2.73],['yarn',-2.23,0]]],
 ['pottery',[['kiln',0,0],['potwheel',2.6,0],['potshelf',0,2.52]]]
]);
function fitCraft(profile,edges,anchor,roll,rate,vacant,rows,occupy){
 const plan=craftPlans.get(profile.purpose);
 const count=Math.max(1,Math.ceil(rate*plan.length));
 const palette=Math.floor(roll('work-colors')*3);
 const variants=plan.map(([k])=>['loom','dyevat','clothrack','yarn'].includes(k)?palette:Math.floor(roll('work-'+k)*decorStyles[k].length));
 const scale=.84;
 let best;
 // Each disc encloses one slice of the rotated rectangle including corners.
 function samples(k,x,y,t){
  const [w,h]=lifeSizes[k].map(d=>d*scale),n=Math.ceil(w/.55);
  const radius=Math.hypot(w/n,h)/2+.045,points=[];
  for(let i=0;i<n;i++){
   const dx=w*((i+.5)/n-.5);
   const p={x:x+dx*Math.cos(t),y:y+dx*Math.sin(t),radius};
   if(!vacant(p,radius))return null;
   points.push(p);
  }
  return points;
 }
 // Test oriented rectangles within a cluster. Disc bounds are only used
 // against the surroundings, where access and terrain need extra clearance.
 function separate(g,h){
  for(const a of [g.turn,h.turn])for(const t of [a,a+Math.PI/2]){
   const size=o=>{const [w,d]=lifeSizes[o.kind];return scale*.5*(w*Math.abs(Math.cos(t-o.turn))+d*Math.abs(Math.sin(t-o.turn)))};
   if(Math.abs((g.x-h.x)*Math.cos(t)+(g.y-h.y)*Math.sin(t))>size(g)+size(h)+.13)return true;
  }
  return false;
 }
 for(const {a,u,v,len,i} of edges){
  if(len<1.4)continue;
  const bias=roll('work-edge-'+i);
  for(const depth of [1.42,2.65,3.94,1.12])for(const f of [.5,.28,.72,.15,.85]){
   const cx=a.x+u*f*len-v*depth,cy=a.y+v*f*len+u*depth;
   for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2]){
    const turn=Math.atan2(v,u)+angle,cos=Math.cos(turn),sin=Math.sin(turn);
    const used=[],group=[];
    let score=bias-.09*depth;
    for(let j=0;j<plan.length&&group.length<count;j++){
     const [k,dx,dy,tilt=0]=plan[j],rule=placementTags[k];
     if(rule.mode!=='workshop'||!placementWeight(rule,profile,group))continue;
     if(rule.near.length&&!group.some(o=>rule.near.includes(o.kind)))continue;
     const offsets=[[dx,dy]];
     if(j&&k!=='anvil'&&k!=='hammer'&&k!=='tongs')offsets.push([-dx,-dy],[dy,-dx],[-dy,dx]);
     let found=false;
     for(const [x0,y0] of offsets){
      const x=cx+scale*(x0*cos-y0*sin),y=cy+scale*(x0*sin+y0*cos);
      const candidate={kind:k,x,y,turn:turn+tilt,variant:variants[j]};
      if(group.some(o=>!separate(candidate,o)))continue;
      const pts=samples(k,x,y,turn+tilt);
      if(!pts)continue;
      used.push(...pts);group.push(candidate);
      score+=10+1/(1+j)+(x0===dx&&y0===dy?.18:0);
      found=true;break;
     }
     if(!found&&!j)break;
    }
    if(group.length&&(!best||score>best.score))best={group,used,score};
   }
  }
 }
 if(!best)return;
 for(const {kind,x,y,turn,variant} of best.group){
  const r=styledDecoration(kind,x-anchor.x||0,y-anchor.y||0,Math.atan2(Math.sin(turn),Math.cos(turn))*180/Math.PI||0,variant);
  r.scale=scale;rows.push(r);
 }
 // At high density, keep the existing work cart if the yard has space.
 if(rate>.8&&roll('supply-cart')<.58&&placementWeight(placementTags.cart,profile,best.group)){
  cart:for(const {a,u,v,len} of edges){
   if(len<4.2)continue;
   for(const f of [.5,.32,.68]){
    const x=a.x+u*len*f-v*1.35,y=a.y+v*len*f+u*1.35,turn=Math.atan2(v,u);
    const cart={kind:'cart',x,y,turn};
    if(best.group.some(o=>!separate(cart,o)))continue;
    const points=samples('cart',x,y,turn);
    if(!points)continue;
    const r=styledDecoration('cart',x-anchor.x||0,y-anchor.y||0,turn*180/Math.PI||0,0);
    r.scale=scale;rows.push(r);best.used.push(...points);
    break cart;
   }
  }
 }
 best.used.forEach(occupy);
}

const commercialRoles=new Set(["warehouse","merchant","inn","bakery","fisher"]);
// A local trade narrows the catalog. The normal tag exclusions still apply.
function tradeChoices(profile,roll,shore){
`);
}
