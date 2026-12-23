import {html as previous} from '../rda06/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
const src=k=>readFileSync(new URL('./'+k+'.js',import.meta.url),'utf8');
patch('const dailyDefs={...civicDefs,',src('defs')+'\nconst dailyDefs={...civicDefs,...tradeDefs,');
patch(' if(Object.hasOwn(farmDefs,k)){',src('paint')+' if(Object.hasOwn(farmDefs,k)){');
patch("const festivalKind=k=>flagKind(k)", "const festivalKind=k=>tradeTint(k)||flagKind(k)");
patch(" if(r.fabric)return r.fabric;"," if(r.fabric)return r.fabric;\n if(tradeTint(r.kind))return threadColors(r.kind,r.variant);");
patch('o.fabric.length!==(flagKind(o.kind)?2:3)',"o.fabric.length!==(o.kind==='dyevat'?1:flagKind(o.kind)?2:3)");
patch("if(draft.kind==='bunting')delete draft.fabric;", "if(['dyevat','clothrack','bunting'].includes(draft.kind))delete draft.fabric;");
patch("const linearDecor=new Set([","const linearDecor=new Set(['crate','cask',");
patch("const isBorder=k=>farmLine(k)","const isBorder=k=>cargoLine(k)||farmLine(k)");
patch(" if(kind==='bollard'){",` if(cargoLine(kind)){
  cargoSteps(kind,points,loop,scale,(p,t)=>{
   const q=nwWorldToScreen(p,camera,width,height),pad=z*scale;
   if(q.x>=-pad&&q.x<=width+pad&&q.y>=-pad&&q.y<=height+pad)streetPaint(ctx,kind,variant,q.x,q.y,pad,t);
  });
  return;
 }
 if(kind==='bollard'){`);
patch(" if(farmLine(kind)||kind==='bunting'", " if(cargoLine(kind)||farmLine(kind)||kind==='bunting'");
patch("const decorAliases={",`const decorAliases={...Object.fromEntries(Object.keys(tradeDefs).map((k,i)=>[k,'workshop industry '+(i<8?'blacksmith smithy forge':i<13?'timber stone lumber quarry':i<17?'weaver dyer textiles':'pottery trade shipping')+(k==='cask'?' casks barrels':k==='crate'?' crates':'')])) ,`);
patch("kind==='bollard'?'Draw bollard row':kind", "cargoLine(kind)?'Draw '+name.toLowerCase()+' row':kind==='bollard'?'Draw bollard row':kind");
patch("if(linear&&(farmLine(kind)", "if(linear&&(cargoLine(kind)||farmLine(kind)");
patch("button(kind==='bollard'?'Place one bollard'", "button(cargoLine(kind)?'Place one '+name.toLowerCase():kind==='bollard'?'Place one bollard'");
patch("  if(farmLine(kind))controls",`  if(cargoLine(kind))controls.append(button('Draw '+name.toLowerCase()+' row',()=>{state.choices[kind]=choice;save();place(detail,choice,true);}));
  if(farmLine(kind))controls`);
html=html.replaceAll("['lantern','bollard'].includes(selected.r.kind)","['lantern','bollard','crate','cask'].includes(selected.r.kind)");
patch("   if(i.line&&r.kind==='bollard'){",`   if(i.line&&cargoLine(r.kind)){
    let found=false;
    cargoSteps(r.kind,i.points,r.closed,r.scale,(q,t,d)=>{
     const x=p.x-q.x,y=p.y-q.y,a=t*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
     if((r.kind==='crate'?Math.max(Math.abs(x*u+y*v),Math.abs(y*u-x*v)):Math.hypot(x,y))<=d*r.scale/2+tol)found=true;
    });
    return found;
   }
   if(i.line&&r.kind==='bollard'){`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
