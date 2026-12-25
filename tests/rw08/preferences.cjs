// node --expose-internals tests/rw08/preferences.cjs RW-07.html current-preview.html new-report.json [--rw08]
// Only the in-memory copies of test data are altered in the negative controls.
const assert=require('node:assert/strict');
const {opened,reference,writeNew}=require('../rco01/common.cjs');
const {readEditor}=require('../rco04/compare-adapter.cjs');
const {inspect}=require('../rco05/maps-api.cjs');
const {checks}=require('../rco05/maps-appearance.cjs');
const groups=require('./categories.json');
const archived=process.argv[5]==='--rw08';
assert.equal(process.argv.length,archived?6:5);
const pin=archived?require('./reference.json'):require('../../scripts/development/current-preview.cjs').currentPreview().reference;
if(archived)assert.equal(pin.milestone,'RW-08');
const [previous,current,report]=process.argv.slice(2);
const left=opened(previous),right=opened(current);
assert.equal(right.sha256,pin.sha256);
assert.equal(right.size,pin.bytes);
assert([reference,require('../rw07/reference.json').sha256].includes(left.sha256));

const {decorBook}=readEditor(right,['decorBook'],true);
const mappings=[
  ...groups.map(([key])=>[key,key]),['Everyday',null],['Plants',null],
  ['Orchard trees','Trees'],['Woodland edge','Trees'],
  ['Cottage borders','Gardens'],['Kitchen courtyard','Gardens'],['Bogus',null]
];
const favorites=groups.flatMap(([,,ids])=>ids);
assert.equal(mappings.length,19);
assert.equal(favorites.length,168);
assert.equal(new Set(favorites).size,168);
const recent=favorites.slice(-12);
for(const [category,want] of mappings){
  let stored=JSON.stringify({category,favorites,recent,choices:{bench:0,lantern:-1}});
  // A fresh document bypasses the editor's per-document memoized book.
  const open=()=>decorBook({defaultView:{localStorage:{
    getItem(k){assert.equal(k,'mappo.decor-library.1');return stored},
    setItem(k,value){assert.equal(k,'mappo.decor-library.1');stored=value}
  }}});
  const {state,save}=open();
  assert.deepEqual(state.favorites,favorites);
  assert.deepEqual(state.recent,recent);
  assert.equal(state.choices.bench,0);
  assert.equal(state.choices.lantern,-1);
  assert.equal(state.category,want,category);
  save();
  assert.deepEqual(open().state,state);
}
const original=inspect(left,left.sha256!==reference),direct=inspect(right,true);
assert.deepEqual(original.decorAliases,direct.decorAliases);
assert.deepEqual(original.decorStyles,direct.decorStyles);
const rejected=[];
for(const [name,change] of [
  ['wrong tooltip',tabs=>tabs[0][1][0][2]='wrong tooltip'],
  ['wrong name',tabs=>tabs[1][1][0][1]='wrong name'],
  ['missing item',tabs=>tabs[2][1].pop()],
  ['duplicate ID',tabs=>tabs[5][1].push(tabs[3][1][0])],
  ['misplaced item',tabs=>tabs[0][1].push(tabs[4][1].pop())],
  ['wrong category order',tabs=>tabs.reverse()]
]){
  const copy=structuredClone(direct.decorTabs);
  change(copy);
  assert.throws(()=>checks(original,{...direct,decorTabs:copy},right.sha256),
    /Category order, membership, names and descriptions/,name);
  rejected.push(name);
}
for(const file of [left,right])assert.equal(opened(file.path).sha256,file.sha256);
writeNew(report,{passed:true,reference:left.sha256,candidate:right.sha256,mappings,
  favorites:favorites.length,recent:recent.length,variants:{bench:0,lantern:-1},rejected});
console.log('PASS',mappings.length,'category preferences,',favorites.length,'favorites,',
  recent.length,'recent items, style choices and',rejected.length,'invalid menus rejected');
