// placement · sacred
import {
  fitGroundLayouts,
} from "./estate.js";

export function fitSacred(profile,names,edges,anchor,roll,rate,vacant,rows,occupy){
 const burial=/\b(cemetery|graveyard|churchyard|burial ground)\b/i.test(names);
 const church=/\b(abbey|church|chapel|cathedral)\b/i.test(names);
 const draw=roll('sacred-plan');
 const type=burial?'graves':/\b(crypt|mausoleum)\b/i.test(names)?'crypt':
  /\b(cloister|memorial garden)\b/i.test(names)?'garden':
  /\b(shrine|sanctuary)\b/i.test(names)?'shrine':
  church&&draw<.28?'graves':church&&draw<.46?'crypt':draw<.76?'shrine':'garden';
 const stone=Math.floor(roll('stone')*3),leaf=Math.floor(roll('evergreen')*3);
 const grave=[1,5][Math.floor(roll('marker')*2)];
 const trees=(x,y)=>[[-x,y,'cypress',leaf],[x,y,'cypress',leaf]];
 const mark=[0,0,'memorial',stone],shrine=[0,0,'sanctuary',stone];
 const prayer=[[-1.92,-3.05,'pew',stone],[1.92,-3.05,'pew',stone]];
 const gate=[0,-2.21,'irongate',stone];
 const row=(x,y,n)=>[x,y,'gravestone',grave,n];
 const pair=y=>[row(-2.22,y,2),row(2.22,y,2)];
 const tomb=[0,0,'sarcophagus',stone];
 const layouts=[];
 if(type==='graves'){
  if(rate>.65)layouts.push([gate,...pair(0),...pair(2.82)]);
  if(rate>.38)layouts.push([gate,...pair(0)],[...pair(0),...pair(2.82)]);
  if(rate>.24)layouts.push(pair(0),[row(0,0,3),...trees(3.72,0)]);
  layouts.push([row(0,0,rate>.45?4:2)],[row(0,0,3)],[row(0,0,2)]);
 }else if(type==='crypt'){
  const stairs=[0,0,'cryptstairs',stone];
  if(rate>.53)layouts.push([stairs,[-3,0,'sarcophagus',stone],[3,0,'sarcophagus',stone],...trees(3,-2.86)]);
  if(rate>.32)layouts.push([stairs,[-3,0,'sarcophagus',stone],[3,0,'sarcophagus',stone]],[stairs,...trees(2.97,0)],[tomb,...trees(2.34,0)]);
  layouts.push([stairs],[tomb]);
 }else if(type==='shrine'){
  if(rate>.52)layouts.push([shrine,...prayer,...trees(3.22,.3)]);
  if(rate>.28)layouts.push([shrine,...prayer],[shrine,...trees(3.22,0)]);
  layouts.push([shrine]);
 }
 if(rate>.5)layouts.push([mark,...trees(2.36,0),...trees(2.36,-2.65)]);
 if(rate>.2)layouts.push([mark,...trees(2.36,0)]);
 layouts.push([mark],[[0,0,'cypress',leaf]]);
 return fitGroundLayouts(layouts,'sacred',profile,edges,anchor,roll,vacant,rows,occupy);
}
