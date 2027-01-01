// access · world-access-service.js
import {
  NW_ACCESS_TREASURY, nwAccessFrontageProvider, nwAccessProviderRows, nwAccessRouteScore, nwAccessTuning,
  nwCompareAccessScores, nwDiagnosticCodeIs, nwIsEngineRefusal, nwServiceBuildContext, nwServiceContext,
  nwServiceFail, nwServiceRecords,
} from "mappo:native";

export function nwChooseAccessService(base,intent,m,reconnectWidth=null,tuning=NW_ACCESS_TREASURY,levelOnly=false,requiredRoad=null){
 const start=m.snapshot().spent,config=nwAccessTuning(tuning),c=nwServiceContext(base,intent,m,reconnectWidth);
 if(c.disconnect)return {plan:null,proposal:nwServiceBuildContext(c,null,m),search:{attempts:0,validated:0,work:m.snapshot().spent-start}};
 let best=null,denial=null,unsupported=null,attempts=0,validated=0;
 for(const {road,proximity} of nwAccessProviderRows(c.es,c.entry,m)){
  m.spend();if(best&&proximity>best.score.proximity||attempts>=config.providerAttempts)break;attempts++;
  try{
   // A detached seed supplies the sampler's expected two terminals;
   // no seed geometry is ever inserted into an accepted world.
   if((levelOnly&&road.payload.class!=='ordinary')||(requiredRoad&&road.id!==requiredRoad))continue;
   const seed=nwServiceRecords(c,road,[c.entry,{x:c.entry.x+c.direction.x||0,y:c.entry.y+c.direction.y||0,z:0}],{kind:'roadStation',distance:1,side:'left'},m);
   const route=nwAccessFrontageProvider(seed.path,seed.binding,seed.connection,road,c.es,c.direction,c.bounds,m);
   const plan={roadId:road.id,station:route.station,points:route.points},proposal=nwServiceBuildContext(c,plan,m);validated++;
   const score=nwAccessRouteScore(plan.points,road.id,c.connections[0]?.targetId,m,proximity);
   if(!best||nwCompareAccessScores(score,best.score)<0)best={score,plan,proposal};
  }catch(e){
   if(nwDiagnosticCodeIs(e,'AUTHORITY_RESTRICTION')){denial=e;continue;}
   if(!nwIsEngineRefusal(e,'geometry','relationships','access','access-service'))throw e;
   if(nwDiagnosticCodeIs(e,'CANDIDATE_UNSUPPORTED'))unsupported=e;
  }
 }
 if(best)return {plan:best.plan,proposal:best.proposal,search:{attempts,validated,work:m.snapshot().spent-start,score:best.score}};
 if(denial)throw denial;
 if(unsupported)throw unsupported;
 nwServiceFail('no eligible route in bounded provider search','CANDIDATE_UNAVAILABLE',c.building.id);
}
