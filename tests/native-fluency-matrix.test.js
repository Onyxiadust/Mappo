import {checkFlatWork} from '../scripts/development/flat-work.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {nwPackFluentHistoryBytes,nwUnpackHistoryBytes,nwHistoryStorage} from '../src/native/engine/world-history-bytes.js';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {fluencyPair,fluencySession} from '../scripts/development/royal-fluency.mjs';

test('Fluency actual2K matrix completes all thirty workflows with original independent law',async()=>{
 const {coronationFixture}=await import('../scripts/development/native-current-fixtures.mjs'),{twoThousandOperationCases,runTwoThousandOperation,accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),{nwCreateEditorHost}=await import('../src/native/engine/preview-host.js'),input=await coronationFixture('compact'),oracle=await accelerationLawFactory({numbers:true});
 const cases=twoThousandOperationCases(input);assert.equal(cases.length,30);
 for(const spec of cases){const r=runTwoThousandOperation(nwCreateEditorHost,input,spec,{flatLand:true});assert.equal(r.status,'passed',spec.id);const meter=oracle.meter(),doc={...input.document,project:r.product};assert.deepEqual(oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(doc)),meter,'grid').document.project,r.product);checkFlatWork(r.work,spec.method==='previewLand'?16639:null);assert(r.work.apply.spent<=4000000);assert(r.undoWork.spent<=4000000);assert(r.redoWork.spent<=4000000);}
});
