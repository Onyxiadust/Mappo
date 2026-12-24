// catalog · fortifications
import {
  gateSpan,
} from "../geometry/gates.js";

export const fortDefs={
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

export const defenses=[...Object.keys(fortDefs).slice(0,9),'ruins'];

export const fortWall=k=>k==='curtain'||k==='stockade';

export const fortTower=k=>['turret','bastion','lookout'].includes(k);

export const fortRow=k=>k==='ridgecamp'||k==='bullseye';

export const heraldic=k=>k==='pavilion'||k==='shields';

export const stoneTones=['#e0ccaa','#a1a5aa','#d49a66'],woodTones=['#ad6c37','#dda85e','#794526'];

export function fortGate(a,b,g,r){return gateSpan(a,b,g.t,r.scale*(r.keep?3.25:2.26))}
