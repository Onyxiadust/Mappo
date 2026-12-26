const fs=require('fs'),assert=require('assert/strict')
let html=fs.readFileSync('MappoStudio-RDA-12J.html','utf8')
function patch(a,b){assert.equal(html.split(a).length,2,a);html=html.replace(a,()=>b)}
patch('function drawParcelYards(',fs.readFileSync(__dirname+'/ground.js','utf8')+'\nfunction drawParcelYards(')
patch(' const items=editor?editor.frame(data):data.items;', ' const items=editor?editor.frame(data):data.items;\n drawVerge(ctx,items,view);')
patch('     const at=(l,h)=>({x:center.x+l*u-h*v,y:center.y+l*v+h*u});',`     const mirror=roll('mirror')<.5?-1:1;
     const at=(l,h)=>({x:center.x+l*u-h*mirror*v,y:center.y+l*v+h*mirror*u});`)
patch('const p=at(l,h),r=styledDecoration(k,p.x,p.y,(a+angle)',"const p=at(l,h),r=styledDecoration(k,p.x,p.y,(a+mirror*(angle+.38*(roll('twist'+k)-.5)))")
patch('const pts=[at(-1.5,-3),at(-4,-3),at(-4,3),at(4,3),at(4,-3),at(1.5,-3)];',`const w=3.68+roll('wings')*.46,h=2.79+roll('depth')*.35;
      const pts=[at(-1.5,-h),at(-w,-h),at(-w,h),at(w,h),at(w,-h),at(1.5,-h)];`)
patch("item('bedbundle',-1.15,2.32,.24);","item('bedbundle',-.48-roll('bed')*.95,2.43,.24);")
patch("item('antlers',-1.17,.58,-.32);","item('antlers',-1.05-roll('skull')*.33,.53,-.32);")
patch("if(rate>.5)item('rubble',1.94,-.88,-.28).density=39;",`if(rate>.5)item('rubble',1.94,-.88,-.28).density=39;
      // Both recesses fit within the surveyed disc, clear of wall and rubble.
      if(rate>.38&&placementTags.fern.mode!=='manual'&&placementTags.fern.site==='shade'&&rows.length+group.length<limit){
       const sign=decay<.3?-1:decay<.62?1:roll('shade')<.5?-1:1;
       item('fern',sign*2.37,sign*1.44,roll('fronds')*2,1).scale=.59;
       if(rate>.62&&decay>=.62&&rows.length+group.length<limit)item('fern',-sign*2.34,-sign*1.44,-.45,0).scale=.5;
      }`);
patch("return rule.mode==='manual'||!rule.tags.some(t=>t==='wilderness'||t==='camp')||",`if(kind==='fern')return rule.mode==='manual'||rule.site!=='shade'||!group.some(o=>o.kind==='ruins');
      return rule.mode==='manual'||!rule.tags.some(t=>t==='wilderness'||t==='camp')||`);
new Function(html.split("<script>(function(){")[1].split("nwMountPreview();")[0])()
fs.writeFileSync('MappoStudio-RDA-13.html',html)
