// catalog · estates


export const royalDefs={
 throne:['Throne',1.6,1.72,['Gold','Silver'],'Choose the frame finish and upholstery color.'],
 dais:['Raised dais',4.6,3.38,['Marble','Sandstone','Slate'],'A stepped platform for a throne or sculpture.'],
 runner:['Ceremonial carpet',2.35,5.2,['Gold','Silver'],'A long carpet with colored fabric and metallic trim.'],
 brazier:['Brazier',1.04,1.04,['Lit','Cold'],'A bronze fire bowl with glowing or cold coals.'],
 colonnade:['Column',1.16,1.16,['Marble','Sandstone','Slate'],'Place one column or draw a colonnade.'],
 royalsteps:['Stone staircase',4.24,1.64,['Marble','Sandstone','Slate'],'Decorative stairs for a terrace or platform.'],
 archway:['Ceremonial arch',4.12,.93,['Laurel','Stars','Sun'],'Two piers joined by a gilded stone lintel.'],
 royalbasin:['Ornamental fountain',3.66,3.66,['Pearl','Lagoon','Rose'],'A scalloped marble fountain with a central rosette.'],
 mirrorpool:['Reflecting pool',3.4,7,['Jade','Azure','Midnight'],'Adjust the width and length of a stone-lined pool.'],
 knothedge:['Sculpted hedge',3.45,3.45,['Spiral','Knot','Diamond'],'Clipped boxwood in formal patterns.'],
 parterre:['Formal garden',5,5,['Scrolls','Quatrefoil','Compass'],'Symmetrical beds of boxwood and flowers.'],
 lionstone:['Lion statue',2.58,1.32,['Marble','Sandstone','Slate'],'A reclining lion on a carved plinth.'],
 sanctuary:['Shrine',3.64,4.2,['Copper','Slate','Gilded'],'An octagonal sanctuary with fan steps.'],
 lilypond:['Ornamental pond',4.9,3.64,['Stone','Reeds','Lilies'],'A curved garden pond edged with river stones.'],
 koi:['Koi',.88,.39,['Gold','Calico','Pearl'],'A single ornamental carp.'],
 pads:['Lily pads',1.12,1,['Pink','White','Yellow'],'A small cluster of floating water lilies.'],
 sundial:['Sundial',1.56,1.56,['Brass','Bronze','Iron'],'A stone dial with hour marks and a raised pointer.'],
 pew:['Prayer bench',2.16,.77,['Oak','Pine','Walnut'],'A low wooden seat with a kneeling rail.'],
 gravestone:['Gravestone',1.12,1.98,['Cross','Rosette','Plain','Star','Crescent','Inscribed'],'Place a grave or draw an evenly spaced row.'],
 sarcophagus:['Decorated tomb',1.69,2.61,['Sword','Laurel','Sun'],'An engraved raised memorial.'],
 cryptstairs:['Crypt entrance',2.94,3.2,['Marble','Sandstone','Slate'],'Decorative steps leading down into shadow.'],
 irongate:['Ceremonial gate',3.7,.93,['Gilded','Iron','Bronze'],'A decorative iron gate between stone posts.'],
 cypress:['Cypress',2,2,['Sage','Forest','Blue'],'A dense evergreen crown with a tall shadow.']
};

export const royalCloth=k=>k==='throne'||k==='runner';

export const royalRow=k=>k==='colonnade'||k==='gravestone';

export const adjustableBed=k=>k==='cropbed'||k==='mirrorpool';

export const royalBase=k=>['grit','leaflitter','mirrorpool','lilypond','dais','runner','royalsteps','parterre'].includes(k);
