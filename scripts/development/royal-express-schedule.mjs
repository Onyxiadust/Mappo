import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// RE-02. Schedule whole verified groups. The worker name never selects the
// browser for a 2K imagery session. Its own engine and layout do.
import assert from 'node:assert/strict';

export const canvasIds=Object.freeze([
 '08b','08c','08d','08e','09a','09b1','09c1','09c2','09b2','09b3','09b4','09c3a','09d'
]);

export function canvasLane(id,engine,group){
 assert(SUPPORTED_BROWSERS.includes(engine));
 assert(canvasIds.includes(id)||(id==='05'&&group==='api'));
 switch(group){
  case 'api':return 'current-canvas-'+engine;
  case 'law':return 'current-canvas-law-'+engine;
  case 'supplement':return 'current-supplement-'+engine+'-'+(id==='09d'?'09c3a':id);
  default:throw Error('Unknown Canvas group '+group);
 }
}

export function canvasTimingName({id,group}){
 if(id==='05')return 'rcv05RoadWitness';
 return 'qualifyRcv'+id+(group==='supplement'?'-supplement':group==='law'?'-law':'');
}

export function canvasAssignments(){
 const tasks=[];
 for(const engine of SUPPORTED_BROWSERS){
  for(const group of ['api','law','supplement']){
   for(const id of group==='api'?['05',...canvasIds]:canvasIds){
    const file='royal-canvas-rcv'+id+'-'+engine+(id==='05'?'':'-'+group)+'.json';
    tasks.push({id,engine,group,file,lane:canvasLane(id,engine,group)});
   }
  }
 }
 return tasks;
}

export function scheduledReceipts(imagery){
 return [...canvasAssignments(),...imagery.map(task=>({...task,
  file:'royal-imagery-2k-'+task.engine+'-'+task.layout+'.json'}))];
}

// Existing case verifiers still validate every payload. Also reject duplicate
// copies in an unexpected worker, even if the intended worker has a valid one.
export function verifyScheduledFiles(files,imagery){
 const expected=scheduledReceipts(imagery);
 assert.equal(expected.length,43);
 assert.equal(new Set(expected.map(t=>t.file)).size,43);
 const managed=/^(?:royal-canvas-rcv(?:05|08[b-e]|09)|royal-imagery-2k-).*\.json$/;
 const actual=files.filter(t=>managed.test(t.file));
 const key=t=>t.lane+'/'+t.file;
 assert.deepEqual(actual.map(key).sort(),expected.map(key).sort());
}
