// RDA-12G — Sacred grounds, graveyards and memorials.
// Reconstructed from the adjacent audited snapshots. Each match must be unique.
export default function apply(replace) {
  replace(`   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(craftPlans.has(profile.purpose)){
   fitCraft(profile,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
`, `   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(profile.purpose==='temple'){
   const names=homes.filter(o=>context.role(o.buildingId)==='temple').map(o=>labels.get(o.buildingId)).join(' ');
   fitSacred(profile,names,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  if(craftPlans.has(profile.purpose)){
   fitCraft(profile,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
`);
  replace(`   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`, `   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
    if(roll('enclose')<=.68||profile.purpose==='temple'||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))fitGroup(lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
`);
  replace(`   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`, `   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(context.role(o.buildingId)==='temple'||craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
`);
  replace(` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
 enable('bunting','square');
`, ` enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
 enable('bunting','square');
`);
  replace(`function decorPurpose(label=''){
 const rules=[
  ['castle',/\\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery)\\b/i],
  ['timber',/\\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\\b/i],
  ['textile',/\\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\\b/i],
  ['pottery',/\\b(pottery|kiln|potter|ceramics)\\b/i],
`, `function decorPurpose(label=''){
 const rules=[
  ['castle',/\\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\\b/i],
  ['temple',/\\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery|cemetery|graveyard|churchyard|burial ground|mausoleum|crypt|memorial garden|sanctuary|cloister)\\b/i],
  ['timber',/\\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\\b/i],
  ['textile',/\\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\\b/i],
  ['pottery',/\\b(pottery|kiln|potter|ceramics)\\b/i],
`);
  replace(`// Personal interests bias the draw. They do not override site constraints.
// Coordinates in metres around the main workstation, in parcel-edge axes.
// Companions may drop out independently when a smaller yard needs room.
const craftPlans=new Map([
 ['smith',[
  ['hearthforge',0,0],['anvil',2.22,0],['bellows',-2.02,0],['quench',0,2.07],
`, `// Personal interests bias the draw. They do not override site constraints.
// Coordinates in metres around the main workstation, in parcel-edge axes.
// Companions may drop out independently when a smaller yard needs room.
// Coordinates are relative to the central aisle. Rows share a heading and finish.
function fitSacred(profile,names,edges,anchor,roll,rate,vacant,rows,occupy){
 const burial=/\\b(cemetery|graveyard|churchyard|burial ground)\\b/i.test(names);
 const church=/\\b(abbey|church|chapel|cathedral)\\b/i.test(names);
 const draw=roll('sacred-plan');
 const type=burial?'graves':/\\b(crypt|mausoleum)\\b/i.test(names)?'crypt':
  /\\b(cloister|memorial garden)\\b/i.test(names)?'garden':
  /\\b(shrine|sanctuary)\\b/i.test(names)?'shrine':
  church&&draw<.28?'graves':church&&draw<.46?'crypt':draw<.76?'shrine':'garden';
 const stone=Math.floor(roll('stone')*3),leaf=Math.floor(roll('evergreen')*3);
 const grave=[1,5][Math.floor(roll('marker')*2)];
 const trees=(x,y)=>[[-x,y,'cypress',leaf],[x,y,'cypress',leaf]];
 const mark=[0,0,'memorial',stone],shrine=[0,0,'sanctuary',stone];
 const prayer=[[-1.92,-3.05,'pew',stone],[1.92,-3.05,'pew',stone]];
 const gate=[0,-2.21,'irongate',stone];
 const row=(x,y,n)=>[x,y,'gravestone',grave,n];
 const pair=y=>[row(-2.22,y,2),row(2.22,y,2)];
 const tomb=[0,0,'sarcophagus',stone];
 const layouts=[];
 if(type==='graves'){
  if(rate>.65)layouts.push([gate,...pair(0),...pair(2.82)]);
  if(rate>.38)layouts.push([gate,...pair(0)],[...pair(0),...pair(2.82)]);
  if(rate>.24)layouts.push(pair(0),[row(0,0,3),...trees(3.72,0)]);
  layouts.push([row(0,0,rate>.45?4:2)],[row(0,0,3)],[row(0,0,2)]);
 }else if(type==='crypt'){
  const stairs=[0,0,'cryptstairs',stone];
  if(rate>.53)layouts.push([stairs,[-3,0,'sarcophagus',stone],[3,0,'sarcophagus',stone],...trees(3,-2.86)]);
  if(rate>.32)layouts.push([stairs,[-3,0,'sarcophagus',stone],[3,0,'sarcophagus',stone]],[stairs,...trees(2.97,0)],[tomb,...trees(2.34,0)]);
  layouts.push([stairs],[tomb]);
 }else if(type==='shrine'){
  if(rate>.52)layouts.push([shrine,...prayer,...trees(3.22,.3)]);
  if(rate>.28)layouts.push([shrine,...prayer],[shrine,...trees(3.22,0)]);
  layouts.push([shrine]);
 }
 if(rate>.5)layouts.push([mark,...trees(2.36,0),...trees(2.36,-2.65)]);
 if(rate>.2)layouts.push([mark,...trees(2.36,0)]);
 layouts.push([mark],[[0,0,'cypress',leaf]]);
 // A template includes the gaps between items. Check the whole rectangle
 // so a path, hole or roof cannot run up the aisle or split a pair.
 for(const layout of layouts){
  if(layout.some(([, ,k])=>{
   const rule=placementTags[k];
   return rule.mode!=='sacred'||!placementWeight(rule,profile,[])||
    (rule.near.length&&!layout.some(([, ,other])=>rule.near.includes(other)));
  }))continue;
  const bounds=layout.map(([x,y,k,,n=1])=>{
   const [w,h]=lifeSizes[k],half=(w+(n-1)*1.68)/2;
   return [x-half,x+half,y-h/2,y+h/2];
  });
  const lo=Math.min(...bounds.map(b=>b[2])),hi=Math.max(...bounds.map(b=>b[3]));
  const scale=.81,half=Math.max(...bounds.map(b=>b[1]))*scale,depth=(hi-lo)*scale;
  const approach=layout.some(([, ,k])=>k==='irongate')?1.35:
   layout.some(([, ,k])=>k==='sanctuary'||k==='cryptstairs')?.76:0;
  const nx=Math.ceil(2*half/.55),ny=Math.ceil(depth/.55),rad=Math.hypot(half/nx,depth/ny/2)+.03;
  let best;
  for(const {a,u,v,len,i} of edges){
   if(len<2*half+.5)continue;
   const room=len-2*half-.6;
   for(const fraction of [.5,.22,.78,0,1])for(const inset of [.43,1.12,1.85]){
    const x=half+.3+room*fraction;
    const at=(l,b)=>({x:a.x+u*(x+l)-v*(inset+b),y:a.y+v*(x+l)+u*(inset+b)});
    const score=roll('sacred-edge-'+i)*.32-Math.abs(.5-fraction)-inset*.21;
    if(best&&best.score>=score)continue;
    const samples=[];
    outer:for(let j=0;j<ny;j++)for(let q=0;q<nx;q++){
     const p=at(half*((2*q+1)/nx-1),depth*(j+.5)/ny);
     if(!vacant(p,rad))break outer;
     samples.push({...p,radius:rad});
    }
    if(samples.length!==nx*ny)continue;
    // Try the entrance facing inward first. Leave room for a person to
    // approach the steps or gate without passing through a fence or wall.
    for(const flip of approach?[true,false]:[false]){
     const extra=[];
     if(approach){
      const steps=Math.ceil(approach/.38);
      for(let j=0;j<steps;j++)for(const dx of [-.46,0,.46]){
       const gap=approach*(j+.5)/steps;
       extra.push({...at(dx,flip?depth+gap:-gap),radius:.31});
      }
      if(extra.some(p=>!vacant(p,p.radius)))continue;
     }
     best={score,samples:samples.concat(extra),at,u,v,flip};
     break;
    }
   }
  }
  if(!best)continue;
  const {at,u,v,samples,flip}=best;
  for(const [x,y,k,variant,n=1] of layout){
   const p=flip?at(-x*scale,(hi-y)*scale):at(x*scale,(y-lo)*scale);
   const r=styledDecoration(k,p.x-anchor.x||0,p.y-anchor.y||0,(flip?Math.atan2(-v,-u):Math.atan2(v,u))*180/Math.PI||0,variant);
   r.scale=scale;
   if(n>1){
    r.size=(n-1)*1.68;r.closed=false;r.points=[{x:-r.size/2,y:0},{x:r.size/2,y:0}];
   }
   rows.push(r);
  }
  samples.forEach(occupy);
  return;
 }
}

const craftPlans=new Map([
 ['smith',[
  ['hearthforge',0,0],['anvil',2.22,0],['bellows',-2.02,0],['quench',0,2.07],
`);
}
