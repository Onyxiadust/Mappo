// RT-08. Building plans use the same local frontage frame as the terrace
// entrance. All wings are separate, editable structures on the primary lot.
import {NW_ESTATE_GUILDS,NW_ESTATE_WINGS} from './engine/town-generator.js';

export const NW_HILL_LORDS=Object.freeze({
 auto:'Terrain mix',keep:'Hill keep',abbey:'Cloister',manor:'Manor',inn:'Courtyard inn',
 temple:'Chapel',farm:'Farmstead',merchant:'Trading hall',smithy:'Smithy'
});
export function nwHillRecipe(p){
 if(typeof p.estate!=='string'||!Object.hasOwn(NW_HILL_LORDS,p.estate)||
   !Number.isInteger(p.estates)||p.estates<1||p.estates>6||p.estates>p.homes)
  throw Error('Choose an estate type and 1–6 estates within the requested property count.');
}

export function nwHillKind(p,d,index){
 if(p.estate!=='auto')return p.estate;
 if(index===0){
  if(d.height>0&&['defensive','summit','highland'].includes(p.siting))return 'keep';
  if(d.waterSteps!==null&&d.waterSteps<=3)return 'merchant';
  if(d.height<0)return 'farm';
  if(p.travel==='foot')return 'abbey';
  return 'manor';
 }
 const choices=d.height>0?['abbey','temple','inn','manor']:['farm','smithy','merchant','inn'];
 return choices[(index-1+p.seed%4)%4];
}

export function nwHillScore(c,p,d,index){
 const ratio=d.height/(p.rise*p.levels);
 const preference={keep:ratio*95,abbey:ratio*42,temple:ratio*32,manor:ratio*28,
  merchant:90/(1+(d.waterSteps??30)),farm:-ratio*45,inn:-c.pathLength*.5,smithy:0,
  auto:p.siting==='defensive'||p.siting==='summit'?ratio*90:index===0?30:0};
 return c.score+c.depth*.7+preference[p.estate];
}

export function nwHillPlan(c,kind,style){
 const guild=NW_ESTATE_GUILDS[kind==='keep'?'manor':kind==='abbey'?'temple':kind];
 const w=Math.min(12,c.width/2-1.4);
 // Reserve a service yard, at least two metres of open ground and one
 // metre behind the deepest wing. The door lies 1.2 m inside the lot.
 const h=Math.min(19,Math.floor(c.depth-9)),holes=[];
 const ring=points=>points.map(([x,y])=>({x,y}));
 const box=(l,b,r,t)=>ring([[l,b],[r,b],[r,t],[l,t]]);
 const wing=Math.max(2.5,Math.floor(w*.56)),inner=w-wing;
 let outer=box(-w,0,w,h),height=7;
 if(kind==='keep'||kind==='abbey'){
  height=kind==='keep'?14:9;
  if(kind==='keep'){
   const a=w-3,b=h-3;
   outer=ring([[-a,0],[a,0],[a,-.6],[w,-.6],[w,2.5],[w-.9,2.5],[w-.9,b],[w,b],[w,h],[a,h],[a,h-1],[-a,h-1],[-a,h],[-w,h],[-w,b],[-w+.9,b],[-w+.9,2.5],[-w,2.5],[-w,-.6],[-a,-.6]]);
  }
  const inset=kind==='keep'?3.6:2.8;
  holes.push(box(-w+inset,2.6,w-inset,h-inset).reverse());
 }else if(kind==='manor'){
  height=10;
  outer=ring([[-inner,0],[inner,0],[inner,-.6],[w,-.6],[w,h],[inner,h],[inner,h*.6],[-inner,h*.6],[-inner,h],[-w,h],[-w,-.6],[-inner,-.6]]);
 }else if(kind==='inn'){
  outer=ring([[-w,0],[w,0],[w,h],[inner,h],[inner,h*.43],[-inner,h*.43],[-inner,h],[-w,h]]);
 }else if(kind==='temple'){
  height=11;
  const a=Math.max(2,w*.38),b=h*.34,t=h*.68;
  outer=ring([[-a,0],[a,0],[a,b],[w,b],[w,t],[a,t],[a,h],[-a,h],[-a,t],[-w,t],[-w,b],[-a,b]]);
 }else if(kind==='merchant'){
  outer=ring([[-w,0],[w,0],[w,h*.72],[inner,h*.72],[inner,h],[-w,h]]);
 }else if(kind==='smithy'){
  height=5;
  outer=ring([[-w,0],[inner,0],[inner,h*.33],[w,h*.33],[w,h],[-inner,h],[-inner,h*.67],[-w,h*.67]]);
 }else{
  height=5;
  outer=ring([[-w,0],[w,0],[w,h*.5],[.5,h*.5],[.5,h],[-w,h]]);
 }
 const wings=[];
 function add(key,x,y){
  const [,width,depth,rise]=NW_ESTATE_WINGS[key];
  wings.push({outer:box(x,y,x+width,y+depth),height:rise,key});
 }
 const width=key=>NW_ESTATE_WINGS[key][1],l=-c.width/2+1,r=c.width/2-1;
 const rear=c.depth-2.3,y=rear-4.2;
 add(guild.wing,l,y);
 if(r-l>=width(guild.wing)+width(guild.store)+2)add(guild.store,r-width(guild.store),y);
 if(y-h>=8&&r-l>=18)add(kind==='keep'?'coach':guild.store,r-width(kind==='keep'?'coach':guild.store),h+1.6);
 if(style%2){
  for(const loop of [outer,...holes,...wings.map(v=>v.outer)]){
   for(const v of loop)v.x=-v.x||0;
   loop.reverse();
  }
 }
 return {outer,holes,height,wings};
}
