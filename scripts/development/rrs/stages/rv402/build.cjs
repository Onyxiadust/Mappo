const fs=require('fs'),crypto=require('crypto')
const src=fs.readFileSync('MappoStudio-RDA-14.html','utf8')
if(crypto.createHash('sha256').update(src).digest('hex')!=='7509b1136296665f8205b683d4c9685f1556ac77a79c7c24932884384ee68735')throw Error('Expected original RDA-14')
const at=src.indexOf('function yardModel('), start=src.indexOf(' const plants=surveyParcelYards(',at), end=src.indexOf(' for(const [id,lot] of lots)lot.rows',start)
if(at<0||start<at||end<start)throw Error('Missing yard functions')
const helper=`// Preview and commit can create different snapshots of the same layout.
// Keep one survey across snapshots, separate from the per-plan frame cache.
// Only generated rows are reusable. Saved rows always come from the live map.
let lastYardSurvey=null;
function yardSurveyKey(plan,project,existing,appearance){
 const {areas,paths,roads,bounds}=plan;
 const {groundDetail,groundCoverage,...settings}=appearance??{};
 // Compare the actual inputs, including the evaluated scatter obstacles.
 // Ground detail on saved decorations only affects painting.
 const visualFree=JSON.stringify(settings,(k,v)=>k==='groundDetail'?undefined:v);
 return [JSON.stringify([areas,paths,roads,bounds]),JSON.stringify(project?.world),
  JSON.stringify(existing),visualFree];
}
`
const reuse=` const key=yardSurveyKey(plan,project,existing,appearance);
 const free=lots.get(freeYard).rows,manual=free.length;
 if(lastYardSurvey&&key.every((part,i)=>part===lastYardSurvey.key[i])){
  for(const [id,rows] of lastYardSurvey.generated)lots.get(id).rows=rows;
  for(const row of lastYardSurvey.wild)free.push(row);
 }else{
`+src.slice(start,end).trimEnd().split('\n').map(l=>' '+l).join('\n')+`
  const generated=new Map();
  for(const [id,lot] of lots)if(!lot.saved)generated.set(id,lot.rows);
  lastYardSurvey={key,generated,wild:free.slice(manual)};
 }
`
fs.writeFileSync('MappoStudio-RV4-02.html',src.slice(0,at)+helper+src.slice(at,start)+reuse+src.slice(end))
