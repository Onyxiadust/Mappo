'use strict';
const {load}=require('./common.cjs');
const scale=(ps,f)=>ps.map(({outer,holes})=>{
 const avg=k=>outer.reduce((n,v)=>n+v[k],0)/outer.length,x=avg('x'),y=avg('y');
 return {holes,outer:outer.map(v=>({x:x+(v.x-x)*f,y:y+(v.y-y)*f}))};
});
function req(kind,name='world',value,i=0){
 const source=load(name),r={kind,source},areas=source.plan.areas;
 if(kind==='forest'||kind==='forest-outline'){
  r.entity=[...source.wilderness.forestLayers.keys()][i];
  if(kind==='forest')r.seed=value??73;
  else r.polygons=scale(source.wilderness.sources.find(s=>s.key===r.entity).operations[0].shape.polygons,value??.98);
 }else if(kind==='river'){
  r.entity=[...source.channels.keys()][i];r.settings={width:value??98,meander:50,banks:0};
 }else{
  const a=areas.filter(v=>kind==='town-outline'?v.kind==='settlement':v.waterKind==='lake')[i];
  r.entity=a.id;r.polygons=scale(a.polygons,value??.99);
 }
 return r;
}
module.exports={req,scale};
