// Studio · local edits
import {
  nwCommitForests, nwForestOutline, nwLakeEditSteps, nwRegenerateSettlement, nwRiverEditSteps,
  nwSettlementEditSteps, nwStudioOwners,
} from "mappo:native";
import {nwStudioRoadSteps} from "./roads.js";
import {nwGroveSurvey} from "../forest/scatter.js";

export function* nwLocalStudioSteps({kind,source,entity,seed,polygons,settings,preserve}){
 if(kind==='road')return {city:yield* nwStudioRoadSteps(source,entity,settings)};
 if(kind==='settlement'){
  const {world,city,homes,streets,densityOnly}=yield* nwRegenerateSettlement(source,entity,seed,true,settings,preserve);
  const ownership=nwStudioOwners(world);
  return {city:{...city,ownership,initialOwners:ownership},homes,streets,densityOnly};
 }
 function* edit(){
  if(kind==='river')return yield* nwRiverEditSteps(source,entity,settings);
  if(kind==='lake-outline')return yield* nwLakeEditSteps(source,entity,polygons,settings);
  if(kind==='town-outline')return yield* nwSettlementEditSteps(source,entity,polygons);
  if(kind==='forest-outline')return nwForestOutline(source,entity,polygons);
  if(kind==='forest')return yield* nwCommitForests(source,entity,seed,true,settings);
  throw Error('Unknown Studio operation.');
 }
 // Borrow scratch space only during synchronous work. Neither a suspended
 // draft nor a cancelled worker can lend a survey to another request.
 const steps=edit(),survey=new Map();
 try{
  for(;;){
   const previous=nwGroveSurvey.active;
   let step;
   try{nwGroveSurvey.active=survey;step=steps.next();}
   finally{nwGroveSurvey.active=previous;}
   if(step.done)return {city:step.value};
   yield step.value;
  }
 }finally{survey.clear();steps.return();}
}
