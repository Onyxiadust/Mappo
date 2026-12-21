import {writeFileSync} from 'node:fs';
import {chooseSite} from './foundation.mjs';
import {candidate,world,cases,land,limits} from './fixtures.mjs';
const examples=cases.map(([name,h],i)=>{
 const mesh=land(h),result=chooseSite(mesh,world,[candidate()],limits);
 const plan=result.rejected[0]??result.plan;
 const X=x=>30+x*30,Y=z=>144-z*32;
 const ground=[];
 for(let x=0;x<14;x++){
  const q=i===5?[x+0.5,7]:[6,x+0.5];
  for(const d of [-0.5,0.5]){
   const z=h(...(i===5?[x+0.5+d,7,x,7]:[6,x+0.5+d,6,x]));
   ground.push([X(x+0.5+d),Y(z)]);
  }
  if(!mesh.point(q).sides.length)throw Error('Outside example');
 }
 const a=X(i===5?2:4),b=X(i===5?10:12);
 const accepted=plan.kind!=='refused';
 const profile=ground.map(p=>p.join(',')).join(' ');
 const message={
  level:'The ground is already level. No earthwork is needed.',
  foundation:'The rear drops one metre. Fill beneath the floor keeps the doorway at ground level.',
  terrace:'The ground rises one metre behind the door. Cut into the slope to keep the floor level.',
  earthwork:'The corners look level, but a two-metre peak lies inside the footprint. Try another site.',
  'access-slope':'The approach climbs too steeply before reaching the door. The house itself would fit.',
  'split-ground':'A cliff cuts through the house. This site needs a different footprint or location.'
 }[plan.reason??plan.kind];
 return `<article><h2>${name}</h2><strong class="${accepted?'yes':'no'}">${accepted?{level:'Ready',foundation:'Propose fill',terrace:'Propose terrace'}[plan.kind]:'Skip this site'}</strong>
 <svg viewBox="0 0 480 222" role="img" aria-label="${message}">
 <polygon points="30,194 ${profile} 450,194" fill="#d6dfbd"/>
 <polygon points="${a},144 ${a},66 ${(a+b)/2},28 ${b},66 ${b},144" fill="${accepted?'#dfb170':'#cec9c0'}" opacity=".65"/>
 <path d="M${a} 66L${(a+b)/2} 28L${b} 66" stroke="#844a36" stroke-width="7" fill="none"/>
 <polyline fill="none" points="${profile}" stroke="#517845" stroke-width="4"/>
 <path d="M${a} 144H${b}" stroke="#173e49" stroke-width="4" stroke-dasharray="${accepted?'none':'8 5'}"/>
 <text x="30" y="214">${i===5?'West':'Approach'}</text><text x="450" y="214" text-anchor="end">${i===5?'East':'Rear'}</text>
 ${i===5?'':`<rect x="${a}" y="105" width="21" height="37" fill="#554532"/><text x="${a-9}" y="119" text-anchor="end">Door</text>`}</svg>
 <p>${message}</p></article>`;
});
writeFileSync(process.argv[2],`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>REL-06 · Foundations of Stone</title>
<style>*{box-sizing:border-box}body{max-width:1270px;margin:auto;padding:4vw;background:#f5f2ea;color:#183e42;font:16px/1.5 system-ui}h1,h2{font:normal 2em Georgia;margin:.3em 0}h1{font-size:clamp(34px,5vw,64px)}h2{font-size:26px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:16px}article{background:#fffefa;padding:20px;border:1px solid #dfdcd1;border-radius:14px}strong,small{font:bold 13px monospace;letter-spacing:1px;text-transform:uppercase}.yes{color:#29653b}.no{color:#9a452e}svg{width:100%;margin-top:12px;fill:#183e42}header{max-width:760px;margin-bottom:28px}p{margin-bottom:0}footer{font-size:14px;margin-top:24px}summary{cursor:pointer}</style>
<header><small>MappoStudio · REL-06 · Engine examples</small><h1>Where can this house stand?</h1>Six sites for the same generated cottage. Green follows the ground. The dark line marks a level floor at the entrance. A dashed floor means the planner rejected the site. House outlines are illustrative.</header>
<main>${examples.join('')}</main><footer><details><summary>What rules did these examples use?</summary><p>For this experiment only, allow up to 1.2 m of cutting or filling, 25% grade along the path and 10% across it. The planner checks the whole footprint and path width. The drawings show one cross-section each. This report does not edit or save a map.</p></details></footer></html>`);
