import {html as previous} from '../rda02/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
// Preserve the existing IDs, titles and descriptions while ordering related items together.
const original=html.slice(html.indexOf('const decorTabs=['),html.indexOf('const decorStyles='));
const items=new Map([...original.matchAll(/^  (\['(\w+)','[^']*','[^']*'\])/gm)].map(m=>[m[2],m[1]]));
const categories=[
 ['Plants',['oak','apple','pear','cherry','spruce','birch','shrub','hazel','hedge','flowers','lavender','daisy','rose','potager','raised','herb']],
 ['Fences',['rail','picket','stone','corner']],
 ['Everyday',['firewood','laundry','well','rain','cart']]
];
const list=categories.flatMap(([,keys])=>keys);
assert.equal(list.length,25);
assert.deepEqual([...items.keys()].sort(),list.slice().sort());
patch(original,'const decorTabs=[\n'+categories.map(([name,keys])=>" ['"+name+"',[\n  "+keys.map(k=>items.get(k)).join(',\n  ')+']]').join(',\n')+'\n];\n'+
`const decorCategoryLabels={Plants:'Plants & gardens',Fences:'Fences & walls',Everyday:'Everyday'};
const decorCategoryHelp={Plants:'Trees, shrubs, flowers and vegetable beds.',Fences:'Fences, stone walls and garden corners.',Everyday:'Wells, barrels, laundry and work yard supplies.'};
const previousGardenTabs=['Orchard trees','Woodland edge','Cottage borders','Kitchen courtyard'];
`);
patch("category:decorTabs.some","category:previousGardenTabs.includes(stored?.category)?'Plants':decorTabs.some");
patch("name==='Plants'?'Plants & gardens':name==='Fences'?'Fences & walls':name","decorCategoryLabels[name]??name");
patch("make('span',categoryName)","make('span',decorCategoryLabels[categoryName]??categoryName)");
patch("items.map(e=>e[1]).join(' · ')","decorCategoryHelp[categoryName]??categoryName");
patch("const decorAliases={",`const decorAliases={
 apple:'orchard trees fruit',pear:'orchard trees fruit',cherry:'orchard trees fruit blossoms',
 spruce:'woodland edge pine',birch:'woodland edge',hazel:'woodland edge bush',
 lavender:'cottage borders flowers',daisy:'cottage borders daisy',rose:'cottage borders rose',
 raised:'kitchen courtyard garden vegetables',herb:'kitchen courtyard garden pot',rain:'kitchen courtyard water',`);
patch('const terms=[name,category,decorAliases','const terms=[name,category,decorCategoryLabels[category],decorAliases');
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
