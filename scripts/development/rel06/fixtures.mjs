import {indexedMesh} from '../rel04/velocity.mjs';
export const limits={cutMm:1200,fillMm:1200,grade:0.25,bank:0.1};
export const world={entities:[],relations:[],allocation:{namespaces:[{namespace:'a'.repeat(32),highWater:2}]}};
const p=(x,y)=>({x,y});
export function candidate(x=6,style=1){
 return {owner:{id:'e:'+ 'a'.repeat(32)+':1'},style,lot:{entry:p(x,4),rotation:0,width:10,depth:11,
  parcel:[{outer:[p(x-5,3),p(x+5,3),p(x+5,15),p(x-5,15)],holes:[]}],
  r:{id:'e:'+'a'.repeat(32)+':2'},path:[p(x,4),p(x,1)],station:{kind:'endpoint',end:'start'}}};
}
export function land(h){
 const faces=[];
 for(let x=0;x<24;x++)for(let y=0;y<16;y++){
  const vertex=(a,b)=>[a,b,h(a,b,x,y)];
  const a=vertex(x,y),b=vertex(x+1,y),c=vertex(x+1,y+1),d=vertex(x,y+1);
  for(const vertices of [[a,b,c],[a,c,d]])faces.push({vertices,support:'land'});
 }
 return indexedMesh(faces);
}
export const cases=[
 ['Level ground',()=>0,'level'],
 ['Downhill foundation',(x,y)=>Math.min(0,(4-y)*0.125),'foundation'],
 ['Hillside terrace',(x,y)=>Math.max(0,(y-4)*0.125),'terrace'],
 ['Hidden peak',(x,y)=>x===6&&y===8?2:0,'earthwork'],
 ['Steep entrance',(x,y)=>y===2?1:0,'access-slope'],
 ['Cliff through the lot',(x,y,i)=>i>=8?2:0,'split-ground']
];
