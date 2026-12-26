// roads · schema
import {
  NW_CANVAS_SCHEMA,
} from "mappo:native";

NW_CANVAS_SCHEMA.$defs.objectSettings.properties.roadFinish={
 type:'object',additionalProperties:false,required:['surface','weathering'],
 properties:{surface:{type:'string',enum:['auto','track','gravel','cobbles','dressed','classic']},weathering:{type:'number',minimum:0,maximum:100}}
};
