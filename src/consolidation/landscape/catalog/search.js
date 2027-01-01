// catalog · search
import {
  farmDefs,
} from "../../decorations/catalog/farms.js";
import {
  fortDefs,
} from "../../decorations/catalog/fortifications.js";
import {
  royalDefs,
} from "./estates.js";
import {
  tradeDefs,
} from "../../decorations/catalog/trade.js";
import {
  wildDefs,
} from "./highlands.js";

export const decorAliases={...Object.fromEntries(Object.keys(wildDefs).map((k,i)=>[k,'wilderness natural features '+(i<5?'woodland floor forest':i<9?'pond edge water bank':i<15?'rocky hollow': 'abandoned camp')+' '+({grit:'pebbles',outcrop:'rock',windfall:'log trunk',flotsam:'branch',ribs:'skeleton',antlers:'bones',ruins:'ruins wall rubble',denhole:'den hole'}[k]??'')])) ,...Object.fromEntries(Object.keys(fortDefs).map((k,i)=>[k,'military fortifications '+(i<9?'castle defense outpost':i<14?'field camp':'training yard')])) ,...Object.fromEntries(Object.keys(royalDefs).map((k,i)=>[k,'royal religious '+(i<7?'court palace':i<12?'palace gardens':i<18?'prayer garden':'chapel grounds cemetery graveyard')])) ,...Object.fromEntries(Object.keys(tradeDefs).map((k,i)=>[k,'workshop industry '+(i<8?'blacksmith smithy forge':i<13?'timber stone lumber quarry':i<17?'weaver dyer textiles':'pottery trade shipping')+(k==='cask'?' casks barrels':k==='crate'?' crates':'')])) ,...Object.fromEntries(Object.keys(farmDefs).map(k=>[k,'farm farming agriculture '+farmDefs[k][3].join(' ')])),cow:'farm livestock cattle cows',sheep:'farm livestock lamb',feeder:'farm livestock trough food',plough:'farm plow',ditch:'farm irrigation water canal',vineyard:'farm grapes vines trellis',plankwalk:'farm bridge irrigation',eagle:'monument square bird',obelisk:'monument square',memorial:'monument square plaque',royalflag:'festival street flags banner',pennant:'festival street flags',bunting:'festival street string flags',merchant:'market green fruit cloth carts',townwell:'market green village',inlay:'street details decorative paving mosaic',grate:'street details drain cover',bollard:'street details posts bollards',dining:'outdoor dining',chair:'outdoor dining chairs seating',stool:'outdoor dining stools seating',picnic:'outdoor dining',barrow:'workshop yard',toolrack:'workshop yard tools',oven:'workshop yard bakery',coop:'backyard shelters poultry',privy:'backyard shelters toilet',kennel:'backyard shelters kennel',fishnet:'goods in the sun fish nets',rug:'goods in the sun carpet',hideframe:'goods in the sun drying leather',bench:'benches seating',lantern:'streetlight street lights lamppost',signpost:'sign post arrows',fountain:'plaza square',stall:'market vendor shop fabric fruit',hitch:'horse inn stable',notice:'notice board inn',
 bedrock:'rock cliff ledge exposed stratum slab ridge sandstone slate lichen outcrop mountain summit geology wilderness',
 rockfall:'stone rock cliff scree talus avalanche gravel sandstone slate lichen mountain geology wilderness',
 tuft:'grass grasses tuft tussock weed roadside wild verge meadow country rural',
 wildflowers:'daisies wildflowers flowers buttercup cornflower verge meadow rural roadside',
 pebbles:'rock pebble stones gravel road verge rural shoulder',
 forksign:'sign post arrows fork trail junction crossroads turn wayside directions wooden rural',
 pads:'water lily lilies lake pond garden freshwater shallow royal pool',
 cattails:'reeds bank swamp marsh wetland water shore pond wilderness',rushes:'reeds wetland marsh shore pond wilderness water bank',
 shorestones:'wilderness pond river bank water shore pebbles gravel',flotsam:'coast shoreline driftwood branch beach sea wilderness',
 dunegrass:'beach grass coast coastal sand dune sea ocean shoreline wilderness',shells:'shells sand beach coastal seashell clam scallop ocean shoreline wilderness',
 riverstone:'river rock boulder submerged wake ripples current water shoreline wilderness',
 apple:'orchard trees fruit',pear:'orchard trees fruit',cherry:'orchard trees fruit blossoms',
 spruce:'woodland edge pine',birch:'woodland edge',hazel:'woodland edge bush',
 lavender:'cottage borders flowers',daisy:'cottage borders daisy',rose:'cottage borders rose',
 raised:'kitchen courtyard garden vegetables',herb:'kitchen courtyard garden pot',rain:'kitchen courtyard water',oak:'tree oak shade leafy',shrub:'bush bushes greenery',potager:'vegetables vegetables garden beds crops',flowers:'flower bed border wildflowers',hedge:'bush border hedges',rail:'wood wooden fence',picket:'wooden white fence',stone:'wall masonry fieldstone fence',corner:'corner fence garden',firewood:'logs axe woodpile',laundry:'washing clothes basket line',well:'water well bucket stones',cart:'handcart wagon barrel crates workshop'};
