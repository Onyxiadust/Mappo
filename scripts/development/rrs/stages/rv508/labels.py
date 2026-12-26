"""Separate fitting from settled sign drawing while preserving the RV4 motion path."""
def apply(src):
    def replace(old,new):
        nonlocal src
        if src.count(old)!=1:
            raise ValueError(('Expected one sign renderer site',old[:90],src.count(old)))
        src=src.replace(old,new)
    replace('function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null,warm=false,memo=null){',
            'function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null,warm=false,memo=null,fitOnly=false,ink=null){')
    replace('  const placed=memo?.placed??[],faces=[],limit=Math.min(320,width-32);',
            '''  const placed=memo?.placed??[],faces=memo?.fresh??[],limit=Math.min(320,width-32);
  const boxes=[];''')
    replace('   for(let i=0;i<placed.length;i++)leader(memo.anchors[i],placed[i].x,placed[i].y);',
            '   for(let i=0;i<placed.length;i++)if(!ink||ink[i])leader(memo.anchors[i],placed[i].x,placed[i].y);')
    replace('   let fitted=metrics?.get(row.text);',
            '   let fitted=metrics?.get(row.text),glyph;')
    replace('    let title=row.text,measured=measure.measureText(title).width;',
            '    let title=row.text,measured=(glyph=measure.measureText(title)).width;')
    replace("     title=chars.join('')+'…';measured=measure.measureText(title).width;",
            "     title=chars.join('')+'…';measured=(glyph=measure.measureText(title)).width;")
    replace('''   leader(row.point,x,y);
   if(memo)anchors.push(row.point);
  }
  if(memo&&!reuse){memo.placed=placed;memo.anchors=anchors;}
  // Motion never uses a settled layout. Keep the moving sign faces warm.
  const doc=!reuse&&metrics&&placed.length&&ctx.canvas?.ownerDocument;''',
            '''   if(!fitOnly)leader(row.point,x,y);
   if(memo){
    anchors.push(row.point);
    // Include the pin, leader, rounded border and actual glyph ink. A
    // combining mark or italic overhang can extend beyond the sign face.
    boxes.push({
     x0:Math.min(row.point.x,x-w/2,x-(glyph?.actualBoundingBoxLeft??w/2))-6,
     x1:Math.max(row.point.x,x+w/2,x+(glyph?.actualBoundingBoxRight??w/2))+6,
     y0:Math.min(row.point.y,y-13,y+1-(glyph?.actualBoundingBoxAscent??13))-6,
     y1:Math.max(row.point.y,y+13,y+1+(glyph?.actualBoundingBoxDescent??13))+6
    });
   }
  }
  if(memo&&!reuse){
   memo.placed=placed;memo.anchors=anchors;memo.boxes=boxes;
   if(fitOnly){memo.fresh=faces;ctx.restore();return memo;}
  }
  // Prepare the same first 48 moving faces as an ordinary settled paint.
  const doc=(!reuse||memo.fresh)&&metrics&&placed.length&&ctx.canvas?.ownerDocument;
  if(memo?.fresh)memo.fresh=null;''')
    replace('   if(!warm&&ruler!==ctx)setFont();',
            '''   if(ink&&!ink[faceIndex-1])continue;
   if(!warm&&ruler!==ctx)setFont();''')
    replace(' function drawBuildingLabels(ctx,view,plan,live,width,height,moving=false){',
            ''' const noSigns={placed:[],anchors:[],boxes:[]};
 function signBoundsAt(memo,i){return memo.boxes[i];}
 function prepareBuildingLabels(ctx,view,plan,live,width,height,moving=false){
  if(moving||live||review)return null;
  return collectBuildingLabels(ctx,view,plan,live,width,height,moving,true);
 }
 function drawBuildingLabels(ctx,view,plan,live,width,height,moving=false,prepared=null,intersects=null){
  if(!prepared)return collectBuildingLabels(ctx,view,plan,live,width,height,moving,false);
  // Hit testing sees every sign, even when only a few need fresh ink.
  visibleSigns=prepared.placed;
  if(!visibleSigns.length){prepared.fresh=null;return;}
  let ink=null;
  if(intersects){
   ink=new Uint8Array(visibleSigns.length);
   let count=0;
   for(let i=0;i<ink.length;i++){
    const {x0,y0,x1,y1}=signBoundsAt(prepared,i);
    if(intersects(x0,y0,x1,y1)){ink[i]=1;count++;}
   }
   if(!count&&!prepared.fresh)return;
  }
  nwDrawTradeSigns(ctx,[],width,height,[],movingSignMetrics,true,prepared,false,ink);
 }
 function collectBuildingLabels(ctx,view,plan,live,width,height,moving,prepare){''')
    replace('''  visibleSigns=[];
  if(!el('nw-building-labels').checked||width<64||height<50)return;''',
            '''  if(!prepare)visibleSigns=[];
  if(!el('nw-building-labels').checked||width<64||height<50)return noSigns;''')
    replace('  if(!buildingLabels.size&&!change)return;', '  if(!buildingLabels.size&&!change)return noSigns;')
    replace('''   if(memo.placed){
    visibleSigns=nwDrawTradeSigns(ctx,[],width,height,[],movingSignMetrics,true,memo);''',
            '''   if(memo.placed){
    if(prepare)return memo;
    visibleSigns=nwDrawTradeSigns(ctx,[],width,height,[],movingSignMetrics,true,memo);''')
    replace('  }else stillSigns=null;\n  const rows=[],roofs=[];',
            '  }else stillSigns=null;\n  if(prepare&&!memo)return null;\n  const rows=[],roofs=[];')
    replace('  visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving||warm?movingSignMetrics:null,warm,memo);',
            '''  if(prepare)return nwDrawTradeSigns(ctx,rows,width,height,roofs,movingSignMetrics,true,memo,true);
  visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving||warm?movingSignMetrics:null,warm,memo);''')
    return src
