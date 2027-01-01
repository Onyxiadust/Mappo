// Generated meadow plots represent open ground. The underlying native
// meadow and terrace materials already paint it, including ground coverage.
// Recognize the shipped generator's polygon even in a saved world with no
// scatter layer. Keep farm fields, custom materials and hand-painted areas.
function nwDefaultMeadow(palette,layer,op){
 const b=op.binding;
 if(layer.key!=='wild'||op.mode!=='paint'||!/^plot\d+$/.test(op.key)||
    b?.libraryKey!=='wild'||b.slot!=='ground.fill'||b.recipeKey!=='meadow')return false;
 const polys=op.shape.polygons;
 if(polys?.length!==1||polys[0].holes.length||polys[0].outer.length!==14)return false;
 const library=palette.libraries.find(l=>l.key==='wild');
 if(library?.pack.lineage!=='5d24512d84a04b309f29d3e6856837aa')return false;
 const recipe=nwBoundPaletteMaterial(palette,b)?.recipe;
 return recipe?.opacity===.74&&recipe.material.kind==='solid'&&recipe.material.color===nwWildColors.meadow;
}
