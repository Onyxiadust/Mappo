// RU-06. Soft town silhouettes on dry, connected 10 m survey cells.
import {nwTownSilhouette} from './engine/town-generator.js';

const shapes={natural:'Natural',circle:'Circular',long:'Elongated',crescent:'Crescent',clusters:'Clustered',sprawl:'Sprawling'};
const quarters={mixed:'Mixed quarters',residential:'Residential',commercial:'Commercial',workshop:'Workshop'};
export function nwGrowthRecipe(g,base){
 const valid=(n,max)=>Number.isInteger(n)&&!Object.is(n,-0)&&n>=0&&n<=max;
 if(!base.homes||!g||typeof g!=='object'||Array.isArray(g)||Object.keys(g).length!==6||
  !['shape','quarter','density','compactness','satellites','gaps'].every(k=>Object.hasOwn(g,k))||
  typeof g.shape!=='string'||!Object.hasOwn(shapes,g.shape)||typeof g.quarter!=='string'||!Object.hasOwn(quarters,g.quarter)||
  !valid(g.density,100)||!valid(g.compactness,100)||!valid(g.satellites,3)||typeof g.gaps!=='boolean')
  throw Error('Choose a district shape, quarter, 0–100 density and compactness, and up to three satellites with home lots enabled.');
 return Object.freeze({...g});
}

// Align the long axis with nearby frontage. Sampling is advisory. Every
// candidate still has to pass the connected boundary and support tests.
export function nwGrowthField(seed,patch,p){
 const g=p.growth,ring=nwTownSilhouette(g),salt=p.civilizationSeed??p.seed;
 let dx=0,dy=0;
 for(const c of patch){
  const x=(c.x-seed.x)/10,y=(c.y-seed.y)/10;
  if(x*x+y*y<=5){dx+=x*c.roadSteps;dy+=y*c.roadSteps;}
 }
 const len=Math.hypot(dx,dy);
 if(len){dx/=len;dy/=len;}else{dx=0;dy=1;}
 const cache=new Map();
 return (c,near)=>{
  if(!cache.has(c)){
   const x=(c.x-seed.x)/10,y=(c.y-seed.y)/10;
   const u=x*dy-y*dx,v=x*dx+y*dy;
   const a=50+u*(g.shape==='long'?8:12),b=(g.shape==='long'?39:12)+v*12;
   let inside=false;
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[i],[bx,by]=ring[j];
    if((ay>b)!==(by>b)&&a<(bx-ax)*(b-ay)/(by-ay)+ax)inside=!inside;
   }
   const noise=((Math.imul(c.x+salt,73856093)^Math.imul(c.y-salt,19349663))>>>0)/4294967296;
   const form=g.shape==='natural'?noise*2:g.shape==='circle'?-Math.hypot(u,v-2.5)*2:
    g.shape==='long'?-2.7*Math.abs(v-1):g.shape==='sprawl'?noise*4:0;
   cache.set(c,form+(inside&&g.shape!=='natural'?7:0)+noise*.5-
    Math.hypot(x,y)*(.35+g.compactness*.014)-c.roadSteps*(.25+g.density*.014));
  }
  return cache.get(c)+near*(.25+g.compactness*.012);
 };
}

export function nwAssignQuarters(districts,p){
 const g=p.growth;
 for(const [i,d] of districts.entries()){
  const role=d.heart?.kind;
  d.quarter=g.quarter!=='mixed'?g.quarter:
   role==='market'||role==='crossroads'?'commercial':role?'residential':
   d.satellite?'workshop':['commercial','residential','workshop'][i%3];
 }
}

// Blend toward homes at the edge. Workshops prefer longer yards and shops
// prefer short paths. No change to the requested lot dimensions.
export function nwQuarterOrder(list,d){
 const score=c=>c.score+(d.quarter==='workshop'?c.depth*.8:d.quarter==='commercial'?-c.pathLength*.9:0);
 list.sort((a,b)=>score(b)-score(a));
}
export function nwQuarterBuilding(d,c,index){
 const distance=Math.hypot(c.entry.x-d.center.x,c.entry.y-d.center.y);
 if(d.quarter==='residential'||index>0&&(distance>48||index%4===3))return null;
 return d.quarter==='commercial'?'merchant':'smithy';
}
export function nwGrowthRoom(c,taken,g,d){
 const edge=Math.min(1,Math.hypot(c.entry.x-d.center.x,c.entry.y-d.center.y)/70);
 const spacing=(100-g.density)*(.08+edge*.08);
 return !taken.some(t=>t.r===c.r&&t.station.side===c.station.side&&
  Math.abs(c.station.distance-t.station.distance)<(t.width+c.width)/2+spacing);
}
