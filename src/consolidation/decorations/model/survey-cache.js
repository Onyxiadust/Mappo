// model · survey cache


export function yardSurveyKey(plan,project,existing,appearance){
 const {areas,paths,roads,bounds}=plan;
 const {groundDetail,groundCoverage,...settings}=appearance??{};
 // Compare the actual inputs, including the evaluated scatter obstacles.
 // Ground detail on saved decorations only affects painting.
 const visualFree=JSON.stringify(settings,(k,v)=>k==='groundDetail'?undefined:v);
 return [JSON.stringify([areas,paths,roads,bounds]),JSON.stringify(project?.world),
  JSON.stringify(existing),visualFree];
}
