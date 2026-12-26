// node --expose-internals tests/batch06/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {pathToFileURL}=require('node:url');
const [file,pin,engine]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['firefox','chromium'].includes(engine));
(async()=>{
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config),errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1100,height:740}});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('PASS '))console.log(m.text())});
  await p.goto(pathToFileURL(input.path).href);
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  console.log(engine,browser.version(),pin);
  await p.evaluate(()=>{
   const {world:w,edit:e}=window.Mappo;
   const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+' '+JSON.stringify({a,b}).slice(0,460))};
   const reset=()=>w.generate({preset:'small',name:'Yards',seed:17,replace:true,mode:'roads-only'});
   const parcel=(x=20,width=60)=>put({operation:'land-create',minX:x,minY:40,maxX:x+width,maxY:60});
   const parcels=()=>w.getEntities('parcel').slice().sort((a,b)=>{const min=(e,k)=>Math.min(...e.geometry.polygons[0].outer.map(v=>v[k]));return min(a,'y')-min(b,'y')||min(a,'x')-min(b,'x')});
   const id=()=>parcels()[0].id;
   const oak=x=>({kind:'oak',x,y:0,size:2,turn:0,scale:1,points:[]});
   const apply=r=>e.apply(r.reviewId,r.effects.map(f=>f.id));
   const preview=q=>e.preview(q,e.vertexReference());
   const put=q=>apply(preview(q));
   const decorate=lists=>put({operation:'canvas-appearance-edit',expectedRevision:w.getSnapshot().revision,
    text:JSON.stringify({format:'mappo-canvas-state',formatVersion:1,requiredDomains:['mappo.canvas-appearance/1'],defaults:{},regions:[],
     objects:lists.map((yard,i)=>({targetId:parcels()[i].id,settings:{yard}}))})});
   const single=(xs=[-12])=>{reset();parcel();decorate([xs.map(oak)])};
   const pair=()=>{reset();parcel(20,30);parcel(50,30);decorate([[oak(0)],[oak(0)]])};
   const read=()=>{
    const canvas=JSON.parse(w.exportArchive()).canvas;
    return parcels().map(({id,geometry})=>{
     const ring=geometry.polygons[0].outer;
     const mean=k=>ring.reduce((sum,p)=>sum+p[k],0)/ring.length;
     const row=canvas.objects.find(r=>r.targetId===id);
     return row.settings.yard.map(r=>[r.kind,r.x+mean('x'),r.y+mean('y'),r.turn]);
    });
   };
   const list=xs=>xs.map(x=>Array.isArray(x)?['oak',...x]:['oak',x,50,0]);
   const unchanged=()=>{const {savedAt,workspace,...doc}=JSON.parse(w.exportArchive());return JSON.stringify([doc,e.history()])};
   const lifecycle=(q,expected,affected=expected)=>{
    const before=read(),snapshot=unchanged(),r=preview(q);
    eq(unchanged()===snapshot,true,'Review mutation');
    const panel=document.getElementById('nw-review-details');
    if(!panel.open)panel.querySelector('summary').click();
    const items=document.getElementById('nw-yard-review');
    eq(items.getClientRects().length>0,true,q.operation+' visible Review');
    const details=items.textContent;
    const shown=details.split('\n').filter(s=>s.startsWith('oak ')).sort();
    const want=affected.flat().map(([,x,y])=>'oak · '+x.toFixed(2)+', '+y.toFixed(2)+' m').sort();
    eq(shown,want,q.operation+' Review');
    e.cancel(r.reviewId);eq(unchanged()===snapshot,true,'Cancel mutation');
    put(q);eq(read(),expected,'Apply '+q.operation);
    e.undo();eq(read(),before,'Undo');
    e.redo();eq(read(),expected,'Redo');
    w.importArchive({text:w.exportArchive(),replace:true});eq(read(),expected,'Open');
    console.log('PASS '+q.operation+' '+JSON.stringify(expected));
   };
   const refuse=q=>{
    const before=unchanged();let reason;
    try{preview(q)}catch(err){reason=err.message}
    if(!reason)throw Error('Unexpected acceptance '+q.operation);
    eq(unchanged()===before,true,'Refused edit changed state');
    console.log('PASS refusal '+reason);
   };
   const address=i=>({targetId:id(),polygonIndex:0,ringIndex:0,vertexIndex:i});
   const split=cut=>({operation:'land-split',targetId:id(),axis:'x',cut});
   single();
   lifecycle({operation:'vertex-insert',edge:address(1),fraction:.5},[list([38])]);
   lifecycle({operation:'vertex-delete',vertices:[address(2)]},[list([38])]);
   single();refuse(split(20));lifecycle(split(50),[list([38]),[]]);
   single([-12,0,0,12]);lifecycle(split(50),[list([38,50,50]),list([62])]);
   single([40]);refuse(split(50));
   single();lifecycle({operation:'translate',targetId:id(),dx:5,dy:0},[list([43])]);
   single();lifecycle({operation:'rotate',targetIds:[id()],angleDegrees:90},[list([[50,38,90]])]);
   single();lifecycle({operation:'scale',targetIds:[id()],mode:'resize',factor:.25},[list([47])]);
   single();lifecycle({operation:'replicate',mode:'copy-mirror-x',targetIds:[id()],dx:0,dy:30},[list([38]),list([[62,80,180]])],[list([[62,80,180]])]);
   pair();lifecycle({operation:'land-shared-edge',targetId:id(),otherId:parcels()[1].id,cut:32},[[],list([35,65])]);
   pair();lifecycle({operation:'land-merge',targetId:id(),otherId:parcels()[1].id},[list([35,65])]);
  });
  assert.deepEqual(errors,[]);
  console.log('PASS',engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
