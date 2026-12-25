// placement · woodland
import {
  nwDiversityWord,
} from "mappo:native";

export function placeWoodlandEdges({existing, put, rate}){
  // Decorate only a few clear woodland edges, even in dense forests.
  for(const tree of existing){
   if(!['oak','pine'].includes(tree.appearance?.key)||!tree.radius)continue;
   const seed=(Math.round(tree.x*113)^Math.imul(Math.round(tree.y*97),7937))>>>0;
   if(nwDiversityWord(seed,'parcels','woods','chance')/4294967296>rate*.22)continue;
   const a=seed%6283/1000-3.141;
   const at=d=>({x:tree.x+Math.cos(a)*(tree.radius+d),y:tree.y+Math.sin(a)*(tree.radius+d)});
   if(put(seed%2?'fern':'mushrooms',at(1.7),a,1,1,'edge',tree.id,'near'))
    put(seed%3?'leaflitter':'windfall',at(6),a,1,.76,'edge',tree.id,'far');
  }
}
