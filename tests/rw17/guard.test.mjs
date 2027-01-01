import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateReplacementCoordinator} from '../../src/native/preview-editor-commands.js';

test('RW-17 reload checks share replacement state through drafts, clean replay and recovery',()=>{
 const state={view:{session:1,document:{project:{world:{name:'Town'}},workspace:{}}},pending:false,matches:true};
 const commands=nwCreateReplacementCoordinator({
  view:()=>state.view,pending:()=>state.pending,matchesProject:()=>state.matches,dismiss(){}
 });
 commands.accepted(state.view,'generate',true,false);
 const original=state.view;
 assert.equal(commands.needsProtection(),false);
 state.pending=true;
 assert.equal(commands.needsProtection(true),true);
 assert.equal(commands.needsProtection(),true);
 state.pending=false;
 state.view={...original,document:{...original.document,workspace:{camera:{zoom:2}}}};
 state.matches=false;
 assert.equal(commands.needsProtection(),true);
 state.matches=true;
 assert.equal(commands.needsProtection(),false);
 state.view={...original,document:{...original.document,artwork:{entries:[]}}};
 assert.equal(commands.needsProtection(),true);
 commands.accepted(state.view,'open',false,true);
 assert.equal(commands.needsProtection(),true);
 commands.accepted(state.view,'open',false,false);
 assert.equal(commands.needsProtection(true),false);
 assert.equal(commands.needsProtection(),false);
 commands.accepted(state.view,'generate',false,false);
 assert.equal(commands.needsProtection(),true);
});
