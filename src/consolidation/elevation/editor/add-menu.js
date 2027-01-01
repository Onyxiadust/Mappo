// add menu · preview-add-menu.js


export const NW_ADD_GROUPS=[
 ['Structures',[
  ['building-functional','Functional building','A building that needs clear road access.'],
  ['building','Decorative building','A standalone building that needs no driveway.']
 ]],
 ['Land',[
  ['parcel','Parcel','Mark a plot of land for a property.'],
  ['settlement','Settlement','Define a settlement boundary around part of the map.'],
  ['region','Region','Define a region that can give buildings a shared appearance.']
 ]],
 ['Infrastructure',[
  ['road','Road','Draw a road with automatic water crossings.']
 ]],
 ['Nature',[
  ['mountain','Mountain','Raise or lower the ground by 10 m, even inside a mountain.'],
  ['forest','Forest','Draw a closed boundary to plant a forest. Review the trees before applying.'],
  ['lake','Lake','Draw a closed shoreline to create a lake.'],
  ['river','River','Trace a river route to form both banks.']
 ]]
];

export function nwAddThumbnail(doc,kind){
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 76 38');svg.setAttribute('aria-hidden','true');
 function path(d,fill,stroke='none',width=1,dash=''){
  const p=doc.createElementNS(svg.namespaceURI,'path');
  for(const [k,v] of Object.entries({d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round'}))p.setAttribute(k,v);
  if(dash)p.setAttribute('stroke-dasharray',dash);
  svg.append(p);
 }
 function roof(x,y,w,h,light,dark){
  path('M'+(x+2)+' '+(y+3)+'h'+w+'v'+h+'h-'+w+'Z','#32423433');
  const half=h/2;
  path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',dark,'#65483a');
  path('M'+x+' '+y+'h'+w+'v'+half+'h-'+w+'Z',light);
  path('M'+x+' '+(y+half)+'h'+w,'none','#fff5d4',1.3);
 }
 const route='M-3 34Q21 34 31 21T79 4';
 const zone='M10 12L27 4 57 6 67 17 58 31 31 35 9 26Z';
 if(kind==='building-functional'||kind==='building'){
  if(kind==='building-functional'){
   path('M38 20V33M4 33H72','none','#b6a283',6);
   path('M4 33H72','none','#fffae6',1,'5 4');
   roof(22,4,32,20,'#e99d62','#b45437');
  }else{
   roof(23,9,28,20,'#7b9ba0','#48676e');
   path('M47 7h5v7h-5Z','#ffdda0','#685a4a');
  }
 }else if(kind==='parcel'){
  path('M16 8L56 4 62 29 22 34Z','#f1dc9c','#967331',1.6,'4 3');
  for(const pt of ['16 8','56 4','62 29','22 34'])path('M'+pt+'m-2 -2h4v4h-4Z','#fff','#876933');
 }else if(kind==='settlement'||kind==='region'){
  path(zone,kind==='region'?'#b0d8cd':'#e5d9b8','#477c67',1.5,'4 2');
  if(kind==='settlement'){
   path('M11 22L65 15M38 32L35 6','none','#fffaf0',3);
   for(const [x,y] of [[20,10],[42,7],[27,23],[46,20]])roof(x,y,10,6,'#dc9262','#9e573d');
  }else path('M27 5L34 18 23 31M34 18L65 16','none','#477c67',1.4);
 }else if(kind==='mountain'){
  path('M5 31 24 10 34 20 46 4 71 31Z','#b99362','#785137',1.6);
  path('M46 5 70 31 52 31Z M24 11 34 21 30 26Z','#896341');
  path('M34 20 46 4 57 16 49 14 45 18 42 14Z','#fff9df','#785137',1);
  path('M5 31H71','#a8b978','#547447',2);
 }else if(kind==='forest'){
  for(const [x,y] of [[24,5],[48,3],[37,10]]){
   path('M'+x+' '+y+'l-8 13h4l-7 9h22l-7-9h4Z','#51916a','#2a654d');
   path('M'+x+' '+y+'v22h11l-7-9h4Z','#26634c');
  }
 }else if(kind==='lake'){
  path('M13 19Q8 7 30 6T48 12Q68 10 65 22T43 31Q19 38 13 19Z','#80c4da','#388aa3',1.5);
  path('M21 16q5-3 10 0t10 0m-5 7q5-3 10 0t10 0','none','#e0f5ff',1.8);
 }else if(kind==='river'){
  const river='M12 -3C8 16 55 5 44 19S45 30 65 41';
  path(river,'none','#468eac',10);path(river,'none','#87cee2',7);
 }else if(kind==='road'){
  path(route,'none','#576464',10);path(route,'none','#9aa39d',7);
  path(route,'none','#fff6d6',1.3,'5 4');
 }
 return svg;
}
