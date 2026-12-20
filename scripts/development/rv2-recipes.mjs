// Keep the Node and offline Studio qualification worlds identical.
export const cases={
 medium:[1200,960,'random',0],small:[720,560,'random',0],
 mountains:[1200,960,'mountains',4],large:[2000,1600,'random',8],
 stress:[2000,1600,'random',20],wooded:[1200,960,'watershed',6]
};

export function rv2Recipe(name,nwEarthPreset,NW_ARCHITECT_DEFAULTS){
 const [width,height,form,count]=cases[name],stress=name==='stress';
 return {...nwEarthPreset(),form,width,height,formatVersion:28,wildBase:27,stage:25,baseVersion:17,
  intensity:stress?'high':'medium',roughness:stress?100:55,wild:{seed:42,cover:name==='wooded'?90:75,farms:48},
  water:{mode:'mixed',seed:42,width:stress?24:12,count:stress?6:0,lakes:stress?4:0,coasts:stress?2:0,shore:'natural',density:stress?'exact':'moderate',locked:false},
  regionPlan:{town:'auto',count,pin:null,seed:42,locked:false,streetSeed:42,parcelSeed:42,buildingSeed:42,density:{0:100},architecture:{...NW_ARCHITECT_DEFAULTS,labels:true,share:35}}};
}
