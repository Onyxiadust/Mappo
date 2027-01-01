const fortDefs={
 curtain:['Castle wall',6,2.2,['Limestone','Granite','Sandstone'],'Draw a curtain wall with battlements and a wall walk.'],
 stockade:['Palisade',6,1.55,['Oak','Pine','Dark'],'Draw a defensive timber wall.'],
 turret:['Round tower',4.6,4.6,['Limestone','Granite','Sandstone'],'Place alone or snap onto a castle wall or palisade.'],
 bastion:['Square tower',4.6,4.6,['Limestone','Granite','Sandstone'],'A square battlement that can attach to a wall.'],
 lookout:['Watchtower',3.8,3.8,['Cedar','Slate','Copper'],'A timber lookout with a peaked roof.'],
 gatehouse:['Gatehouse',10.4,2.9,['Limestone','Granite','Sandstone'],'Twin guard towers with a passage between them.'],
 portcullis:['Portcullis',4.2,1.3,['Iron','Bronze','Timber'],'A freestanding gate across a road.'],
 barricade:['Barricade',3.2,1.5,['Oak','Pine','Dark'],'A portable line of timber stakes.'],
 beacon:['Signal fire',1.94,1.94,['Lit','Cold'],'A raised iron fire basket.'],
 pavilion:['Command pavilion',6,6,['Crown','Star','Diamond','Plain'],'A striped round tent with custom colors and heraldry.'],
 ridgecamp:['Ridge tent',3.65,2.35,['Canvas','Crimson','Pine'],'Place one tent or draw a row.'],
 supplycart:['Covered wagon',4.5,2.28,['Canvas','Ochre','Sage'],'A supply cart with a tied canvas cover.'],
 firepit:['Campfire',1.84,1.84,['Lit','Cold'],'A ring of stones with split logs.'],
 logseat:['Log bench',2.35,.68,['Oak','Birch','Pine'],'A rough seat for a campsite.'],
 bullseye:['Archery target',1.6,1.38,['Red','Blue','Black'],'One straw target or a practice range.'],
 sparring:['Training dummy',1.92,1.08,['Helm','Straw','Leather'],'A padded practice dummy on a timber base.'],
 shields:['Shield rack',2.8,1.39,['Crown','Star','Diamond','Plain'],'A rack of three shields with custom colors and heraldry.'],
 spears:['Weapon rack',3.12,1.45,['Spears','Swords','Axes'],'Practice weapons on a wooden stand.'],
 drillshade:['Canvas awning',3.94,2.74,['Teal','Red','Ochre'],'A striped shelter for a training yard.']
};
const defenses=Object.keys(fortDefs).slice(0,9);
const fortWall=k=>k==='curtain'||k==='stockade';
const fortTower=k=>['turret','bastion','lookout'].includes(k);
const fortRow=k=>k==='ridgecamp'||k==='bullseye';
const heraldic=k=>k==='pavilion'||k==='shields';
const stoneTones=['#e0ccaa','#a1a5aa','#d49a66'],woodTones=['#ad6c37','#dda85e','#794526'];
function fortGate(a,b,g,r){return gateSpan(a,b,g.t,r.scale*(r.keep?3.25:2.26))}
function fortSites(r,pts){
 const sites=[];
 for(const t of r.towers??[]){
  const a=pts[t.edge],b=pts[(t.edge+1)%pts.length];
  if(a&&b)sites.push({...t,p:lineLerp(a,b,t.t),turn:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI});
 }
 if(r.corners)for(let i=r.closed?0:1;i<pts.length-(r.closed?0:1);i++){
  const p=pts[i],a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];
  const turn=Math.atan2(b.y-p.y,b.x-p.x);
  if(Math.cos(turn-Math.atan2(p.y-a.y,p.x-a.x))>.993)continue;
  if(sites.some(s=>lineDistance(p,s.p)<4.3*r.scale))continue;
  if(r.gates?.some(g=>lineDistance(p,fortGate(pts[g.edge],pts[(g.edge+1)%pts.length],g,r).center)<(r.keep?7.55:4.6)*r.scale))continue;
  sites.push({kind:r.kind==='stockade'?'lookout':'turret',variant:r.variant,p,turn:turn*180/Math.PI,auto:true});
 }
 return sites;
}
function fortFit(r,pts){
 const sites=fortSites({...r,corners:false},pts);
 for(const [i,s] of sites.entries()){
  if(sites.slice(0,i).some(o=>lineDistance(s.p,o.p)<(fortDefs[o.kind][1]+fortDefs[s.kind][1])*.49*r.scale))return false;
  if(r.gates?.some(g=>lineDistance(s.p,fortGate(pts[g.edge],pts[(g.edge+1)%pts.length],g,r).center)<(r.keep?7.55:4.36)*r.scale))return false;
 }
 return !r.gates?.some(g=>lineDistance(pts[g.edge],pts[(g.edge+1)%pts.length])<(r.keep?10.5:5.4)*r.scale);
}
function fortSnap(items,p,z){
 let best=null;
 for(const item of items){
  if(!fortWall(item.r.kind))continue;
  const q=closestEdge(p,item.points,item.r.closed);
  if(!q||q.d>Math.max(11/z,1.12*item.r.scale))continue;
  const a=item.points[q.edge],b=item.points[(q.edge+1)%item.points.length];
  for(const t of [0,1]){
   const vertex=t?b:a;
   if(lineDistance(p,vertex)<=Math.max(13/z,1.35*item.r.scale)){q.t=t;q.point=vertex;break}
  }
  if(!best||q.d<best.d)best={...q,item,turn:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};
 }
 return best;
}
