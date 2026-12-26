// catalog · choices
import {
  blooms,
} from "../art/garden.js";
import {
  dailyField,
} from "./daily.js";
import {
  decorTabs,
} from "./menu.js";
import {
  farmDefs,
} from "./farms.js";
import {
  fortDefs,
} from "./fortifications.js";
import {
  lampStyles,
} from "../art/lamps.js";
import {
  royalDefs,
} from "./estates.js";
import {
  tradeDefs,
} from "./trade.js";
import {
  wildDefs,
} from "./wilderness.js";

export const decorCategoryLabels={
 Trees:'Trees & shrubs',Gardens:'Flowers & gardens',Wild:'Wild terrain',
 Water:'Water & shores',Farms:'Farms & livestock',Home:'Home & yard',
 Streets:'Streets & markets',Workshops:'Workshops',Fences:'Fences & forts',
 Camps:'Camps & weapons',Court:'Royal court',Faith:'Faith & monuments'
};

export const decorCategoryHelp={
 Trees:'Shade trees, fruit trees, bushes and hedges.',
 Gardens:'Flowers, planters, vegetable beds and garden tools.',
 Wild:'Rocks, woodland plants, fallen trees and animal traces.',
 Water:'Ponds, reeds, fishing gear, shorelines and irrigation.',
 Farms:'Animals, fodder, crop rows and farming equipment.',
 Home:'Furniture, cooking, laundry, wells and yard shelters.',
 Streets:'Stalls, cargo, street signs, lighting and festival flags.',
 Workshops:'Tools and materials for smiths, builders, weavers and potters.',
 Fences:'Fences, walls, gates, towers and ruined masonry.',
 Camps:'Tents, campfires, supplies, weapons and training gear.',
 Court:'Royal banners, thrones, arches and palace fountains.',
 Faith:'Shrines, burial sites, statues and memorials.'
};

export const previousGardenTabs=new Map([
 ['Orchard trees','Trees'],['Woodland edge','Trees'],
 ['Cottage borders','Gardens'],['Kitchen courtyard','Gardens']
]);

export const decorStyles={...dailyField(3),lantern:lampStyles,bench:['Wood','Stone'],stall:['Produce','Cloth','Bread'],
 ...Object.fromEntries(['apple','pear','cherry','spruce','birch','hazel'].map(k=>[k,['Young','Mature','Broad']])),
 ...Object.fromEntries(blooms.map(k=>[k,['Small','Medium','Full']])),
 raised:['Seedlings','Lettuce','Red cabbage'],herb:['Basil','Mint','Rosemary'],rain:['Shallow','Half full','Full'],
 oak:['Young','Mature','Broad'],shrub:['Small','Medium','Large'],
 flowers:['Straight','Wavy','Curved'],hedge:['Straight','Curved','Wavy']
};

export const decorAliases={...Object.fromEntries(Object.keys(wildDefs).map((k,i)=>[k,'wilderness natural features '+(i<5?'woodland floor forest':i<9?'pond edge water bank':i<15?'rocky hollow': 'abandoned camp')+' '+({grit:'pebbles',outcrop:'rock',windfall:'log trunk',flotsam:'branch',ribs:'skeleton',antlers:'bones',ruins:'ruins wall rubble',denhole:'den hole'}[k]??'')])) ,...Object.fromEntries(Object.keys(fortDefs).map((k,i)=>[k,'military fortifications '+(i<9?'castle defense outpost':i<14?'field camp':'training yard')])) ,...Object.fromEntries(Object.keys(royalDefs).map((k,i)=>[k,'royal religious '+(i<7?'court palace':i<12?'palace gardens':i<18?'prayer garden':'chapel grounds cemetery graveyard')])) ,...Object.fromEntries(Object.keys(tradeDefs).map((k,i)=>[k,'workshop industry '+(i<8?'blacksmith smithy forge':i<13?'timber stone lumber quarry':i<17?'weaver dyer textiles':'pottery trade shipping')+(k==='cask'?' casks barrels':k==='crate'?' crates':'')])) ,...Object.fromEntries(Object.keys(farmDefs).map(k=>[k,'farm farming agriculture '+farmDefs[k][3].join(' ')])),cow:'farm livestock cattle cows',sheep:'farm livestock lamb',feeder:'farm livestock trough food',plough:'farm plow',ditch:'farm irrigation water canal',vineyard:'farm grapes vines trellis',plankwalk:'farm bridge irrigation',eagle:'monument square bird',obelisk:'monument square',memorial:'monument square plaque',royalflag:'festival street flags banner',pennant:'festival street flags',bunting:'festival street string flags',merchant:'market green fruit cloth carts',townwell:'market green village',inlay:'street details decorative paving mosaic',grate:'street details drain cover',bollard:'street details posts bollards',dining:'outdoor dining',chair:'outdoor dining chairs seating',stool:'outdoor dining stools seating',picnic:'outdoor dining',barrow:'workshop yard',toolrack:'workshop yard tools',oven:'workshop yard bakery',coop:'backyard shelters poultry',privy:'backyard shelters toilet',kennel:'backyard shelters kennel',fishnet:'goods in the sun fish nets',rug:'goods in the sun carpet',hideframe:'goods in the sun drying leather',bench:'benches seating',lantern:'streetlight street lights lamppost',signpost:'sign post arrows',fountain:'plaza square',stall:'market vendor shop fabric fruit',hitch:'horse inn stable',notice:'notice board inn',
 apple:'orchard trees fruit',pear:'orchard trees fruit',cherry:'orchard trees fruit blossoms',
 spruce:'woodland edge pine',birch:'woodland edge',hazel:'woodland edge bush',
 lavender:'cottage borders flowers',daisy:'cottage borders daisy',rose:'cottage borders rose',
 raised:'kitchen courtyard garden vegetables',herb:'kitchen courtyard garden pot',rain:'kitchen courtyard water',oak:'tree oak shade leafy',shrub:'bush bushes greenery',potager:'vegetables vegetables garden beds crops',flowers:'flower bed border wildflowers',hedge:'bush border hedges',rail:'wood wooden fence',picket:'wooden white fence',stone:'wall masonry fieldstone fence',corner:'corner fence garden',firewood:'logs axe woodpile',laundry:'washing clothes basket line',well:'water well bucket stones',cart:'handcart wagon barrel crates workshop'};

export const decorBooks=new WeakMap();

export function decorBook(doc){
 if(decorBooks.has(doc))return decorBooks.get(doc);
 const key='mappo.decor-library.1',all=decorTabs.flatMap(t=>t[1].map(e=>e[0]));
 let stored;
 try{stored=JSON.parse(doc.defaultView.localStorage.getItem(key));}catch{}
 const list=value=>Array.isArray(value)?[...new Set(value.filter(k=>all.includes(k)))]:[];
 const state={favorites:list(stored?.favorites),recent:list(stored?.recent).slice(0,12),
  category:previousGardenTabs.get(stored?.category)??decorTabs.find(([key])=>key===stored?.category)?.[0]??null,choices:{}};
 for(const [k,options] of Object.entries(decorStyles)){
  const i=stored?.choices?.[k];
  state.choices[k]=Number.isInteger(i)&&i>=-1&&i<options.length?i:k==='lantern'?0:1;
 }
 function save(){try{doc.defaultView.localStorage.setItem(key,JSON.stringify(state));}catch{}}
 const book={state,save,placed(k){
  state.recent=[k,...state.recent.filter(v=>v!==k)].slice(0,12);save();
 }};
 decorBooks.set(doc,book);return book;
}

export function decorPick(kind,choice,prev){
 const n=decorStyles[kind]?.length;
 if(!n||choice!==-1)return choice??1;
 if(prev===undefined)return Math.floor(Math.random()*n);
 return (prev+1+Math.floor(Math.random()*(n-1)))%n;
}
