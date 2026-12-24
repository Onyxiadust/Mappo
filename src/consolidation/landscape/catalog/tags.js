// catalog · tags
import {
  residentialKinds,
} from "../../decorations/catalog/tags.js";

export function decorationCatalog(){
 const tags=new Set('rim summit base residential domestic modest wealthy garden formal rural agricultural orchard livestock storage commercial market public civic ceremonial religious cemetery royal military defensive training camp industrial metalworking timber textile pottery fishing wilderness woodland shaded shore water ruin freshwater calm shallow river rocky current wetland muddy coastal sand exposed verge fork wayside threshold plateau'.split(' '));
 const sites=new Set('frontage backyard wall entrance corner roadside shoreline cluster centerpiece border field shade water open'.split(' '));
 const catalog=Object.create(null);
 function add(keys,uses,site,near=''){
  const labels=uses.split(' ');
  if(!sites.has(site)||labels.some(t=>!tags.has(t))||new Set(labels).size!==labels.length)throw Error('Unknown or duplicate decoration tag in '+keys);
  for(const k of keys.split(' ')){
   if(!k||catalog[k])throw Error('Duplicate decoration '+k);
   catalog[k]={tags:Object.freeze(labels),site,near:Object.freeze(near?near.split(' '):[])};
  }
 }
 add('bedrock','wilderness rocky exposed rim summit','open');
 add('rockfall','wilderness rocky base','cluster');
 add('windfall stump','woodland wilderness','shade');
 add('fern mushrooms','woodland shaded garden freshwater','shade','oak birch spruce windfall apple');
 add('leaflitter','woodland shaded wilderness','shade','windfall stump oak');
 add('rushes','water shore wilderness freshwater river wetland shallow','shoreline');
 add('cattails','water shore wilderness freshwater wetland muddy shallow','shoreline');
 add('shorestones','water shore wilderness river rocky freshwater coastal','shoreline');
 add('flotsam','shore wilderness coastal exposed','shoreline','shorestones');
 add('outcrop','wilderness rural rocky river freshwater','open');
 add('scree','wilderness rural rocky river freshwater','cluster','outcrop');
 add('grit','wilderness rural river rocky','cluster','outcrop');
 add('tuft','rural wilderness verge plateau summit','roadside');
 add('wildflowers','rural wilderness verge plateau','roadside');
 add('pebbles','rural rocky verge','roadside');
 add('forksign','rural public fork','roadside');
 add('dunegrass','wilderness shore coastal sand exposed','shoreline');
 add('shells','wilderness shore coastal sand','shoreline');
 add('riverstone','wilderness water river rocky current shallow','water');
 add('denhole','wilderness woodland','shade');
 add('knothedge','royal formal garden','border');
 add('parterre lilypond','formal wealthy garden','centerpiece');
 add('koi','garden water','water','lilypond mirrorpool');
 add('pads','garden water freshwater calm wetland shallow','water','lilypond mirrorpool');
 add('cypress','formal religious cemetery garden','border');
 add('vineyard orchardrow','agricultural orchard rural','field');
 add('cropbed','agricultural garden rural','field');
 add('glasshouse','agricultural garden wealthy','backyard');
 add('compost','agricultural garden domestic','corner','cropbed raised');
 add('oak birch spruce hazel','woodland garden','corner');
 add('apple pear cherry','orchard garden rural','backyard');
 add('shrub','garden residential plateau','border');
 add('hedge flowers lavender daisy rose','garden residential','border');
 add('potager raised','garden domestic residential','backyard');
 add('herb','garden domestic residential','wall','raised potager');
 add('curtain stockade','military defensive','border');
 add('turret bastion lookout','military defensive','corner','curtain stockade');
 add('gatehouse portcullis','military defensive','entrance','curtain stockade');
 add('barricade','military defensive','border');
 add('beacon','military defensive','open','lookout');
 add('ruins','ruin wilderness','border');
 add('rail corner','rural agricultural residential','border');
 add('picket stone','residential formal','border');
 add('firewood','domestic rural','wall');
 add('laundry','residential domestic modest','backyard');
 add('well','domestic garden rural','open');
 add('rain','domestic garden','wall','raised');
 add('cart','commercial industrial storage','backyard');
 add('bench','commercial public formal wayside','frontage','fountain stall');
 add('lantern','public civic threshold','roadside');
 add('signpost bollard grate','public civic','roadside');
 add('fountain townwell','civic public market','centerpiece');
 add('urn','garden wealthy formal commercial','entrance','bench');
 add('stall','market commercial','frontage');
 add('hitch trough','commercial livestock wayside','roadside');
 add('notice','commercial public civic','entrance');
 add('eagle obelisk memorial','civic ceremonial','centerpiece');
 add('royalflag pennant','royal ceremonial military','entrance');
 add('bunting','ceremonial market public','frontage');
 add('merchant','market commercial','roadside','stall');
 add('inlay','public formal','centerpiece');
 add('antlers ribs','ruin wilderness','cluster');
 add('rubble','ruin wilderness','cluster','ruins');
 add('bedbundle lostpack','camp wilderness','cluster','firepit ridgecamp');
 add('pavilion','military camp','centerpiece');
 add('ridgecamp supplycart','military camp','open','pavilion');
 add('firepit','wilderness camp','open');
 add('logseat','camp wilderness','cluster','firepit');
 add('bullseye sparring','training military','open');
 add('shields spears drillshade','training military','border','sparring bullseye');
 add('throne','royal ceremonial','centerpiece','dais');
 add('dais','royal ceremonial','centerpiece');
 add('runner','royal ceremonial','entrance','dais');
 add('brazier colonnade','formal royal ceremonial','border');
 add('royalsteps archway lionstone','royal formal ceremonial','entrance');
 add('royalbasin mirrorpool sundial','royal formal garden','centerpiece');
 add('sanctuary','religious ceremonial','centerpiece');
 add('pew','religious','open','sanctuary');
 add('gravestone sarcophagus cryptstairs','religious cemetery','field');
 add('irongate','religious cemetery formal','entrance');
 add('hearthforge','industrial metalworking','wall');
 add('bellows anvil quench','industrial metalworking','cluster','hearthforge');
 add('hammer tongs','industrial metalworking','cluster','anvil');
 add('oreheap ingots','industrial metalworking storage','corner','hearthforge');
 add('logstack lumber','industrial timber storage','corner','sawbench');
 add('sawbench','industrial timber','backyard');
 add('cutstone','industrial','wall');
 add('grindstone','industrial','cluster','cutstone');
 add('loom','industrial textile','backyard');
 add('dyevat clothrack yarn','industrial textile','cluster','loom');
 add('kiln','industrial pottery','backyard');
 add('potshelf potwheel','industrial pottery','cluster','kiln');
 add('crate','commercial storage wayside','cluster','stall merchant');
 add('cask','commercial storage','cluster','stall merchant');
 add('fishrack','fishing shore commercial','shoreline');
 add('fishnet','fishing shore domestic commercial freshwater','shoreline');
 add('grainbag','agricultural storage wayside','corner','farmwagon cropbed');
 add('haystack bale','agricultural storage','corner','farmwagon cropbed');
 add('plough','agricultural rural','open','cropbed vineyard farmwagon');
 add('farmwagon','agricultural rural','open','cropbed vineyard');
 add('hive','agricultural orchard','corner','apple pear cherry orchardrow');
 add('scarecrow','agricultural','field','cropbed');
 add('sheep cow','livestock agricultural','field');
 add('feeder','livestock agricultural','cluster','cow sheep');
 add('ditch','agricultural water','border','cropbed');
 add('plankwalk','agricultural water','entrance','ditch');
 add('dining picnic','residential domestic garden','backyard');
 add('chair stool','residential domestic','cluster','dining picnic oven raised herb');
 add('barrow toolrack','domestic rural','wall');
 add('oven coop kennel privy','residential domestic rural','backyard');
 add('rug','domestic residential','entrance');
 add('hideframe','industrial rural','backyard');
 // Activation is separate from metadata. Complex items use dedicated layout routines.
 function enable(keys,mode){
  for(const k of keys.split(' ')){
   if(!catalog[k]||catalog[k].mode)throw Error('Invalid placement registration '+k);
   catalog[k].mode=mode;
  }
 }
 enable('oak shrub hedge flowers potager rail corner picket stone','boundary');
 enable('cropbed farmwagon apple bale grainbag stall crate cask bench urn raised herb rain fern mushrooms laundry','parcel');
 enable(residentialKinds.join(' '),'parcel');
 enable('fountain townwell inlay','square');
 enable('merchant fishrack','parcel');
 enable('stump denhole grit ruins rubble antlers ribs bedbundle lostpack','landscape');
 enable('eagle obelisk','square');
 enable('curtain stockade turret bastion lookout gatehouse portcullis barricade beacon pavilion ridgecamp supplycart bullseye sparring shields spears drillshade pennant firepit logseat','military');
 enable('throne dais runner brazier colonnade royalsteps archway lionstone royalbasin mirrorpool sundial knothedge parterre lilypond pads koi royalflag','estate');
 enable('sanctuary pew gravestone sarcophagus cryptstairs irongate cypress memorial','sacred');
 enable('hearthforge bellows anvil hammer tongs quench oreheap ingots logstack lumber sawbench cutstone grindstone loom dyevat clothrack yarn kiln potshelf potwheel','workshop');
 enable('haystack plough hive compost scarecrow sheep cow feeder vineyard ditch plankwalk glasshouse orchardrow','field');
 enable('bunting','square');
 enable('tuft wildflowers pebbles forksign','street');
 enable('lantern signpost bollard grate notice hitch trough','street');
 enable('bedrock rockfall','landscape');
 enable('leaflitter windfall shorestones cattails rushes flotsam outcrop scree riverstone dunegrass shells','landscape');
 for(const [k,r] of Object.entries(catalog)){
  r.mode??='manual';
  for(const other of r.near)if(!catalog[other]||other===k)throw Error('Invalid companion for '+k);
  Object.freeze(r);
 }
 return Object.freeze(catalog);
}
