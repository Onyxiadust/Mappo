import assert from 'node:assert/strict';
import {nwSettlementDelta} from '../../src/native/settlement-expansion.js';
const shape=points=>[{outer:points.map(([x,y])=>({x,y})),holes:[]}];
const square=shape([[0,0],[10,0],[10,10],[0,10]]);
const translated=shape([[2,0],[12,0],[12,10],[2,10]]);
const diamond=shape([[-5,5],[5,-5],[15,5],[5,15]]);
const split=shape([[-2,-2],[12,-2],[12,12],[8,12],[8,4],[2,4],[2,12],[-2,12]]);
const triangle=shape([[0,0],[10,0],[0,10]]),other=shape([[0,0],[10,0],[10,10]]);
function check(a,b,add,remove){
 for(const [from,to,gain,loss] of [[a,b,add,remove],[b,a,remove,add]]){
  const {gained,lost}=nwSettlementDelta(from,to);
  assert(Math.abs(gained-gain)<1e-8);
  assert(Math.abs(lost-loss)<1e-8);
 }
}
check(square,square,0,0);
check(square,translated,20,20);
check(square,diamond,100,0);
check(square,split,84,36);
check(triangle,other,25,25);
console.log('PASS symmetric area, shared edges, vertex contact, concavity and edge crossings');
