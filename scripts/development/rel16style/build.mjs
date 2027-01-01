import {html as previous} from '../rel16f2/build.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
let html=previous;
function patch(a,b){
 assert.equal(html.split(a).length,2,a);
 html=html.replace(a,()=>b);
}
import {readFileSync} from 'node:fs';
const source=name=>readFileSync(new URL('./'+name+'.js',import.meta.url),'utf8');
const old=html.slice(html.indexOf('function paintParcelGarden('),html.indexOf('function drawParcelYards('));
patch(old,source('garden')+'\n');
patch('const n=Math.ceil(span*38);','const n=Math.ceil(span*(g.style===\'potager\'?90:62));');
patch('if(gardenTiles.size>=72)','if(gardenTiles.size>=36)');
patch('const leafAtlas=new Map();',source('canopy')+'\nconst leafAtlas=new Map();');
patch('-.94*(x+y)','-.22*(x+y)');
patch('blob(.095,.11,.8,\'rgba(55,43,20,.17)\',35);','');
patch('blob(.055,.06,.81,\'rgba(42,39,19,.22)\',38);','');
patch(`   ctx.save();ctx.translate(x,y);ctx.rotate(nwScatterDrawRotation(i));
   ctx.drawImage(sprite,-r,-r,2*r,2*r);ctx.restore();`,`   drawLitCrown(ctx,sprite,i,x,y,r);`);
export {html};
if(import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],html);
