const decorStyles={
 oak:['Young','Mature','Broad'],shrub:['Small','Medium','Large'],
 flowers:['Straight','Wavy','Curved'],hedge:['Straight','Curved','Wavy']
};
const decorAliases={oak:'tree oak shade leafy',shrub:'bush bushes greenery',potager:'vegetables vegetables garden beds crops',flowers:'flower bed border wildflowers',hedge:'bush border hedges',rail:'wood wooden fence',picket:'wooden white fence',stone:'wall masonry fieldstone fence',corner:'corner fence garden',firewood:'logs axe woodpile',laundry:'washing clothes basket line',well:'water well bucket stones',cart:'handcart wagon barrel crates workshop'};
const decorBooks=new WeakMap();
function decorBook(doc){
 if(decorBooks.has(doc))return decorBooks.get(doc);
 const key='mappo.decor-library.1',all=decorTabs.flatMap(t=>t[1].map(e=>e[0]));
 let stored;
 try{stored=JSON.parse(doc.defaultView.localStorage.getItem(key));}catch{}
 const list=value=>Array.isArray(value)?[...new Set(value.filter(k=>all.includes(k)))]:[];
 const state={favorites:list(stored?.favorites),recent:list(stored?.recent).slice(0,12),
  category:decorTabs.some(t=>t[0]===stored?.category)?stored.category:null,choices:{}};
 for(const [k,options] of Object.entries(decorStyles)){
  const i=stored?.choices?.[k];
  state.choices[k]=Number.isInteger(i)&&i>=-1&&i<options.length?i:1;
 }
 function save(){try{doc.defaultView.localStorage.setItem(key,JSON.stringify(state));}catch{}}
 const book={state,save,placed(k){
  state.recent=[k,...state.recent.filter(v=>v!==k)].slice(0,12);save();
 }};
 decorBooks.set(doc,book);return book;
}
function decorPick(kind,choice,prev){
 const n=decorStyles[kind]?.length;
 if(!n||choice!==-1)return choice??1;
 if(prev===undefined)return Math.floor(Math.random()*n);
 return (prev+1+Math.floor(Math.random()*(n-1)))%n;
}
function styledDecoration(kind,x,y,turn,style){
 const r=decorRecord(kind,x,y,turn);
 if(kind==='oak'||kind==='shrub'){
  r.size=(kind==='oak'?[1.05,1.6,2.15]:[.48,.72,1.05])[style];
  r.variant=37+style;
 }else if(kind==='hedge'||kind==='flowers'){
  const shape=decorStyles[kind][style];
  for(const p of r.points){
   const t=p.x*2/r.size;
   p.y=shape==='Straight'?0:shape==='Wavy'?.34*Math.sin(t*3.6):.8*t*t;
  }
 }
 return r;
}
