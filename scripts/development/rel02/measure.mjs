// Diagnostic only. Small reference meshes and a fixed query mix.
import {prepare} from './ground.mjs';
import assert from 'node:assert/strict';
function measure(fn,n){
 const start=performance.now();
 for(let i=0;i<n;i++)fn(i);
 return +((performance.now()-start)/n).toFixed(4);
}
function run(n){
 const triangles=[];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const v=(a,b)=>[a,b,(a+b)/8];
  const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);
  for(const vertices of [[a,b,c],[c,d,a]])triangles.push({vertices,support:'slope'});
 }
 const start=performance.now(),m=prepare(triangles),prepareMs=performance.now()-start;
 const point=i=>m.point([(i%20)*n/20,n/2]);
 const footprint=()=>m.footprint([[0,0],[1,0],[1,1],[0,1]]);
 const route=()=>m.route([[0,n/2],[n,n/2]],0.5);
 assert.equal(footprint().maxMm,250);
 assert.equal(route().grade.rise,0.125);
 assert.equal(point(0).sides[0].heightMm,n*62.5);
 return {triangles:triangles.length,prepareMs:+prepareMs.toFixed(3),
  pointMs:measure(point,100),footprintMs:measure(footprint,10),routeMs:measure(route,5)};
}
run(2);
console.log(JSON.stringify([2,4,8].map(run),null,2));
