// persistence · yard schema
import {
  NW_CANVAS_SCHEMA, nwCanvasFail,
} from "mappo:native";
import {
  lineLimit,
} from "../geometry/lines.js";
import {
  streetNames,
} from "../catalog/street.js";
import {
  validateDecorations,
} from "./validation.js";

export const yardNames={...streetNames,apple:'Apple tree',pear:'Pear tree',cherry:'Cherry blossom',spruce:'Blue spruce',birch:'Silver birch',hazel:'Hazel bush',lavender:'Lavender',daisy:'White daisies',rose:'Climbing roses',raised:'Raised bed',herb:'Herb planter',rain:'Rain barrel',firewood:'Firewood',laundry:'Clothesline',well:'Garden well',cart:'Work yard',oak:'Tree',shrub:'Shrub',potager:'Kitchen garden',hedge:'Hedge',flowers:'Flower bed',stone:'Stone wall',corner:'Garden corner',rail:'Split rail',picket:'Picket fence'};

export const yardNumber=(minimum,maximum)=>({type:'number',minimum,maximum});

export const yardPoint={type:'object',required:['x','y'],additionalProperties:false,properties:{x:yardNumber(-100000,100000),y:yardNumber(-100000,100000)}};

NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard={type:'array',maxItems:9216,items:{
 type:'object',additionalProperties:false,required:['kind','x','y','size','turn','scale','points'],
 properties:{kind:{type:'string',enum:Object.keys(yardNames)},...yardPoint.properties,
 flip:{type:'boolean'},corners:{type:'boolean'},keep:{type:'boolean'},
 towers:{type:'array',maxItems:lineLimit,items:{type:'object',additionalProperties:false,required:['edge','t','variant','kind'],properties:{edge:yardNumber(0,lineLimit-1),t:yardNumber(0,1),variant:yardNumber(0,2),kind:{type:'string',enum:['turret','bastion','lookout']}}}},
 density:yardNumber(0,100),deterioration:yardNumber(0,100),depth:yardNumber(1,10),fabric:{type:'array',maxItems:3,items:{type:'string',maxLength:7}},variant:yardNumber(0,360),size:yardNumber(.01,512),turn:yardNumber(-360,360),scale:yardNumber(.25,3),
 gates:{type:'array',maxItems:lineLimit,items:{type:'object',additionalProperties:false,required:['edge','t'],properties:{edge:yardNumber(0,lineLimit-1),t:yardNumber(0,1)}}},
 closed:{type:'boolean'},points:{type:'array',maxItems:lineLimit,items:yardPoint}}
}};

export function validateYard(e,items){
 if(e?.kind!=='parcel')nwCanvasFail('Yard objects require a parcel.');
 validateDecorations(items);
}

NW_CANVAS_SCHEMA.properties.decorationDensity=yardNumber(0,100);

NW_CANVAS_SCHEMA.properties.landscapeEdited={type:'boolean'};

// Freehand additions can opt out of the generated survey. Never allow that
// marker on a parcel row or on a replacement for an automatic decoration.
NW_CANVAS_SCHEMA.properties.decorations={
 ...NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard,
 items:{
  ...NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard.items,
  properties:{...NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard.items.properties,independent:{const:true}}
 }
};

// Each edit addresses one versioned candidate. Omit replacement to hide it.
NW_CANVAS_SCHEMA.properties.decorationEdits={
 type:'array',minItems:1,maxItems:NW_CANVAS_SCHEMA.properties.decorations.maxItems,
 items:{type:'object',additionalProperties:false,required:['source','origin'],properties:{
  source:{type:'string',maxLength:512,pattern:'^(?=.{1,512}$)v1:[a-z]+:[A-Za-z0-9:._+-]+$'},
  origin:{type:'string',maxLength:32,pattern:'^[0-9a-f]{32}$'},
  replacement:NW_CANVAS_SCHEMA.$defs.objectSettings.properties.yard.items
 }}
};
