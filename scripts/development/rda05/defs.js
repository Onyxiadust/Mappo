const civicMetals=['Bronze','Stone','Verdigris'];
const civicDefs={
 eagle:['Winged statue',3.65,2.62,civicMetals,'An eagle monument on a stepped stone plinth.'],
 obelisk:['Obelisk',2.16,2.16,civicMetals,'A tapering monument with a gilded tip.'],
 memorial:['Memorial',1.88,1.35,civicMetals,'A plaque engraved with a laurel wreath.'],
 royalflag:['Royal flag',2.26,1.15,['Star','Crown','Diamond','Plain'],'A forked banner with a customizable field and emblem.'],
 pennant:['Pennant',2.26,.81,['Star','Diamond','Crown','Plain'],'A tapered banner with gold edging.'],
 bunting:['Bunting',5,1.2,['Harbor','Festival','Harvest'],'Draw strings of colored flags between posts.'],
 merchant:['Merchant cart',2.46,1.53,['Cloth','Fruit'],'A handcart loaded with textiles or produce.'],
 townwell:['Public well',2.98,2.98,['Sandstone','Limestone','Slate'],'A town well with a timber winch, rope and bucket.'],
 bollard:['Bollard',.48,.48,['Granite','Iron','Timber'],'Place one street post or draw an evenly spaced row.'],
 inlay:['Paving inlay',3.48,3.48,['Rosette','Compass','Diamonds'],'A mosaic set flush with the ground.'],
 grate:['Drain grate',.98,.68,['Brass','Iron','Copper'],'A slotted drain cover set into the paving.']
};
const flagKind=k=>k==='royalflag'||k==='pennant';
const festivalKind=k=>flagKind(k)||k==='bunting';
function festivalColors(r){
 if(r.fabric)return r.fabric;
 if(r.kind==='bunting')return [['#225068','#e9c282','#efe4cc'],['#ae3731','#ebba5d','#155d57'],['#97452e','#d88726','#657032']][r.variant];
 return [r.kind==='royalflag'?'#ae3731':'#155d57','#ebba5d'];
}
