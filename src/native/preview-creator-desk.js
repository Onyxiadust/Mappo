import {nwImageCanvas} from './engine/preview-renderer.js';
import {NW_GALLERY,nwGalleryTheme,nwGalleryRoof} from './preview-gallery.js';
import {NW_GALLERY_EXAMPLES,NW_GALLERY_PALETTE_SCHEMA} from './preview-gallery-examples.js';
import {NW_CREATOR_SURFACES} from './preview-creator-handbook.js';
import {NW_SHARED_ARTWORK_PACK_SCHEMA} from './engine/world-artwork-pack.js';
import {NW_ARTWORK_PACK_V2_SCHEMA} from './engine/world-artwork-updates.js';
import {NW_SHARED_CANVAS_PRESET_SCHEMA} from './engine/world-canvas-preset.js';
import {NW_PRESET_V2_SCHEMA} from './engine/world-preset-updates.js';
import {NW_SCATTER_PRESET_SCHEMA} from './engine/world-scatter-preset.js';
import {NW_THEME_SCHEMA,NW_THEME_V2_SCHEMA,nwValidateTheme} from './engine/world-theme.js';
import {NW_THEME_UPDATE_SCHEMA} from './engine/world-theme-updates.js';

export const NW_DESK_FORMATS={
 'palette-1':['Surface collection',NW_GALLERY_PALETTE_SCHEMA,'Style Packs','Use slot names from the handbook. Include every referenced image in the same library.'],
 'artwork-1':['Building artwork',NW_SHARED_ARTWORK_PACK_SCHEMA,'Artwork catalogue','Each entry needs its resource, footprint dimensions, anchor and allowed rotations. Import adds unassigned entries.'],
 'artwork-2':['Tracked artwork',NW_ARTWORK_PACK_V2_SCHEMA,'Artwork catalogue','Install the base first. Preserve family and entry identities when publishing a newer revision.'],
 'appearance-1':['Appearance defaults',NW_SHARED_CANVAS_PRESET_SCHEMA,'Visual detail','Include only desired city defaults. Keep local overrides out of the file.'],
 'appearance-2':['Tracked appearance',NW_PRESET_V2_SCHEMA,'Visual detail','Use a stable family and a newer revision to update a tracked preset. Check local choices before Apply.'],
 'scatter-1':['Grove settings',NW_SCATTER_PRESET_SCHEMA,'Visual detail → Vegetation and props','Choose built-ins or map prop slots locally. Paint an area after import.'],
 'theme-1':['Theme without groves',NW_THEME_SCHEMA,'Themes → Import theme','Each matching variant needs an included artwork entry. Matching starts skipped.'],
 'theme-2':['Theme with groves',NW_THEME_V2_SCHEMA,'Themes → Import theme','Map each custom prop locally or skip that grove. A new source starts empty.'],
 'updates-1':['Tracked part updates',NW_THEME_UPDATE_SCHEMA,'Themes → Update tracked theme parts','Only tracked materials, appearance and artwork can update together. Install compatible bases separately first.']
};
export function nwGalleryBrief(key){
 const surface=NW_CREATOR_SURFACES.find(row=>row[0]===key);
 let task;
 if(surface){
  const [slot,name,x,y,anchor,side]=surface;
  task=['Create a top-down '+name.toLowerCase()+' PNG for MappoStudio, slot '+slot+'.',
   (128*x)+' × '+(128*y)+' pixels, repeat '+x+' × '+y+' m at 128 px/m.',
   anchor==='world'?'World grid. Match both axes seamlessly.':'U follows the surface and V crosses it. Match horizontally'+(side?'.':' and vertically.'),
   side?'Separate transparent edge strip on the '+side+' side.':'Opaque fill. Supply any edge as a separate file.',
   'No labels, grid, perspective, baked curb or cast shadows. Supply a separate 2 × 2 seam preview. Check bends and junctions.'].join('\n');
 }else if(key==='roof'){
  task='Create an orthographic roof PNG. Target 8 × 8 m, 512 × 512 px, centre anchor (0.5, 0.5). Keep eaves visible. Use transparent corners, no terrain, labels, perspective or cast shadows. Specify allowed quarter-turns. Test at close zoom and Fit. The physical footprint stays independent.';
 }else{
  const [label,,route,tip]=NW_DESK_FORMATS[key];
  task='Prepare '+label.toLowerCase()+' as MappoStudio JSON. Use the attached '+key+' schema and valid example. Return a single JSON object. Preserve format and required domains. Use only supplied pixel data. Never include scripts, remote dependencies, city IDs, placed objects or painted areas.\n'+tip+'\nCheck the schema, then use '+route+' in a disposable city and inspect the native preview. Cancel before sharing if the result is unexpected.';
 }
 return [task,'Style / reference   [describe]','Palette   [colours]','Author   [name]','Version   [revision]','Attribution and licence   [credit and permission]'].join('\n')+'\n';
}

export function nwMountCreatorDesk({make,button,download}){
 const desk=make('details',null,'creator');
 desk.style.cssText='margin:12px 0;padding:12px;background:#eef1e9;border:1px solid #b9c5b4;border-radius:8px;color:#203d36';
 desk.append(make('summary','Creator Desk · Themes, briefs and examples'));
 const action=(parent,title,id,fn)=>{
  const b=button(title,'creator-'+id,fn);b.style.margin='3px';parent.append(b);
 };
 const choose=(title,id,rows)=>{
  const label=make('label',title+' '),select=make('select',null,'creator-'+id);
  select.style.maxWidth='100%';
  for(const [key,text] of rows){const o=make('option',text);o.value=key;select.append(o);}
  label.append(select);desk.append(label);return select;
 };
 desk.append(make('h3','Try a theme'),make('p','Download a snapshot, close Style Packs and open Palette → Themes → Import theme. Review the choices before Apply. Enable matching for compatible rectangular roofs. Groves start empty.'));
 const grid=make('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px';
 desk.append(grid);
 for(const [i,[name,description,...colors]] of NW_GALLERY.entries()){
  const card=make('section'),strip=make('div');
  card.style.cssText='background:#fffdf6;padding:10px;border-radius:6px;display:flex;flex-direction:column;align-items:flex-start';
  strip.style.cssText='display:flex;width:100%;height:24px;border-radius:4px;overflow:hidden;margin-bottom:8px';
  strip.setAttribute('aria-hidden','true');
  for(const color of colors){const s=make('span');s.style.cssText='flex:1;background:'+color;strip.append(s);}
  const roofs=make('div');
  roofs.style.cssText='display:flex;gap:6px;width:100%;margin-bottom:8px';
  desk.addEventListener('toggle',()=>{
   if(!desk.open||roofs.childElementCount)return;
   for(const variant of [0,1]){
    const sample=nwImageCanvas(nwGalleryRoof(i,colors[0],variant),desk.ownerDocument);
    sample.style.cssText='width:calc(50% - 3px);max-width:96px;height:auto;border-radius:3px';
    sample.setAttribute('aria-label',name+(variant?' hipped roof':' gabled roof'));
    roofs.append(sample);
   }
  });
  card.append(strip,roofs,make('strong',name),make('p',description));grid.append(card);
  action(card,'Download '+name,'theme-'+i,()=>{
   const theme=nwGalleryTheme(i);nwValidateTheme(theme);
   download(JSON.stringify(theme),name.replaceAll(' ','-')+'.mappo-theme.json');
  });card.lastChild.style.marginTop='auto';
 }
 const formats=Object.entries(NW_DESK_FORMATS).map(([key,[label]])=>[key,label+' · '+key]);
 desk.append(make('h3','Brief an artist or build a file'),make('p','Choose an image prompt or a structured file brief. Edit the downloaded text and attach the corresponding example and schema for JSON work.'));
 const brief=choose('Brief','brief',[['roof','Roof image'],...NW_CREATOR_SURFACES.map(([k,n])=>[k,n+' · '+k]),...formats]);
 action(desk,'Download brief','text',()=>download(nwGalleryBrief(brief.value),brief.value+'-brief.txt','text/plain'));
 desk.append(make('h3','Check an exchange file'));
 const type=choose('Format','type',formats),help=make('p',null,'creator-help');
 help.setAttribute('aria-live','polite');
 function describe(){const [,,route,tip]=NW_DESK_FORMATS[type.value];help.textContent=route+' — '+tip;}
 type.addEventListener('change',describe);describe();desk.append(help);
 const file=(label,data)=>download(JSON.stringify(data,null,2),type.value+'-'+label+'.json');
 action(desk,'Schema','schema',()=>file('schema',NW_DESK_FORMATS[type.value][1]));
 action(desk,'Valid example','valid',()=>file('example',NW_GALLERY_EXAMPLES[type.value]));
 action(desk,'Invalid example','invalid',()=>file('INVALID',{...NW_GALLERY_EXAMPLES[type.value],cityGeometry:[]}));
 desk.append(make('p','The invalid exercise adds cityGeometry. Remove that field to repair it. A schema checks structure. Use the listed importer to check references, limits and destination choices. Examples are technical samples. Demo art is CC0 by MappoStudio.'));
 return desk;
}
