import assert from 'node:assert/strict';

// Use the same projected marker as a mouse user. Resolve its world position
// with the public API in the browser under test, including its own rounding.
export async function selectSettlement(page,recipe,id){
 const a=key=>page.locator('#nw-studio').locator('#earth-'+key);
 assert.equal(await a('focus').count(),0);
 const point=await page.evaluate(({recipe,id})=>{
  const trial=Mappo.world.previewLandscape({text:JSON.stringify(recipe)});
  const {x,y}=trial.summary.regionPlan.centers.find(c=>c.id===id);
  Mappo.world.cancelGeneration({previewId:trial.previewId});
  return {x,y,width:recipe.width,height:recipe.height};
 },{recipe,id});
 await a('fit').click();
 const position=await a('map').evaluate((c,p)=>{
  const z=Math.min((c.width-64)/p.width,(c.height-64)/p.height);
  return {x:c.clientWidth*(.5+p.x*z/c.width),y:c.clientHeight*(.5-p.y*z/c.height)};
 },point);
 await a('map').click({position});
 if(await a('local-card').isVisible())assert.equal(await a('local-title').textContent(),'Settlement '+id);
 else assert.match(await a('selection').textContent(),new RegExp('Settlement '+id+'\\b'));
}
