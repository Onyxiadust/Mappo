// catalog · highlands
import {
  nwWorldToScreen,
} from "mappo:native";
import {
  streetPaint,
} from "../art/street.js";

export const alpineStyles=['Sandstone','Slate','Lichen'];

export const wildDefs={
 windfall:['Fallen tree',4.8,1.95,['Oak','Mossy','Birch'],'A broken trunk with splintered ends.'],
 stump:['Stump',1.65,1.65,['Oak','Mossy','Birch'],'Exposed roots and growth rings.'],
 mushrooms:['Mushrooms',1.45,1.24,['Honey','Fly agaric','Porcini'],'Adjust the number of caps.'],
 fern:['Fern',1.65,1.65,['Spring','Bracken','Autumn'],'A rosette of feathered fronds.'],
 leaflitter:['Leaf litter',3.4,2.4,['Gold','Copper','Mixed'],'Scatter leaves at adjustable density.'],
 rushes:['Reeds',4,.95,['Fresh','Green','Dry'],'Draw a strip of bank vegetation.'],
 cattails:['Cattails',4,1.2,['Fresh','Green','Dry'],'Draw a strip of flowering rushes.'],
 shorestones:['Shoreline stones',4,.9,['Slate','River','Ochre'],'Trace the waterline with smooth stones.'],
 flotsam:['Driftwood',2.65,1.36,['Silver','Bleached','Cedar'],'A forked branch washed ashore.'],
 outcrop:['Boulder',2.7,2.21,['Granite','Lichen','Sandstone'],'A large faceted rock.'],
 scree:['Scattered rocks',3.6,2.6,['Granite','Lichen','Sandstone'],'Loose rocks with adjustable density.'],
 grit:['Gravel',3.8,2.6,['Grey','Sand','Clay'],'A feathered patch of gravel.'],
 denhole:['Animal burrow',1.75,1.4,['Sand','Loam','Clay'],'A dark opening with a rim of excavated soil.'],
 antlers:['Skull',1.4,1.54,['Deer','Ram','Plain'],'Weathered animal skull.'],
 ribs:['Bones',1.4,1.16,['Ribs','Scattered','Spine'],'Loose animal bones.'],
 ruins:['Ruined foundation',5,1.06,['Granite','Mossy','Sandstone'],'Draw an old wall and adjust its deterioration.'],
 rubble:['Rubble',2.35,1.75,['Granite','Mossy','Sandstone'],'Broken masonry and stone fragments.'],
 bedbundle:['Bedroll',1.55,.92,['Canvas','Sage','Red'],'A rolled blanket tied with leather.'],
 lostpack:['Abandoned supplies',1.82,1.33,['Canvas','Sage','Red'],'A weathered pack, flask and coil of rope.'],
 dunegrass:['Dune grass',1.7,1.5,['Gold','Sage','Straw'],'A tuft of windblown beach grass for the upper shore.'],
 shells:['Seashells',2.1,1.28,['Ivory','Rose','Mixed'],'A scatter of scallop and clam shells. Adjust density for a single shell or a cluster.'],
 riverstone:['River stone',3,1.6,['Slate','River','Ochre'],'A partly submerged stone. Rotate its wake to follow the current.'],
 bedrock:['Exposed bedrock',6.6,3.6,alpineStyles,'Flat fractured slabs for high ledges. Adjust density for more layers and loose flakes.'],
 rockfall:['Fallen stones',5.6,4.3,alpineStyles,'Broken stones spreading downhill from a cliff. Rotate the fan and adjust its density.']
};

export const wildControl=k=>k==='ruins'?'deterioration':['mushrooms','leaflitter','scree','grit','rubble','shells','pebbles','bedrock','rockfall'].includes(k)?'density':null;

export function wildStrip(c,k,chain,view,scale,v,r){
 const {width,height,camera}=view,z=scale*camera.zoom;
 const step=k==='ruins'?.91:k==='shorestones'?.54:k==='cattails'?.79:.64;
 for(let j=1;j<chain.length;j++){
  const a=nwWorldToScreen(chain[j-1],camera,width,height),b=nwWorldToScreen(chain[j],camera,width,height);
  const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.round(d/z/step));
  const t=-Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
  let lo=0,hi=1;
  for(const [x,dx,w] of [[a.x,b.x-a.x,width],[a.y,b.y-a.y,height]]){
   if(!dx){if(x< -2*z||x>w+2*z)hi=-1;continue}
   const u=(-2*z-x)/dx,bound=(w+2*z-x)/dx;
   lo=Math.max(lo,Math.min(u,bound));hi=Math.min(hi,Math.max(u,bound));
  }
  for(let i=Math.floor(lo*n);i<Math.ceil(hi*n);i++){
   const u=(i+.5)/n;
   streetPaint(c,k,v,a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,z,t,{index:i+j*253,span:d/n/z,deterioration:r?.deterioration});
  }
 }
}
