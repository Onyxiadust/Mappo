// Test-only insertion at the startup boundary of a disposable editor copy.
{
  let presentation;
  const travel = nwTravelPresentation;
  nwTravelPresentation = function(target,frame,options) {
    if (target === ctx) presentation = {frame,options};
    return travel.apply(this, arguments);
  };
  const ensure = (ok,reason) => { if (!ok) throw Error(reason); };
  function surface(width,height) {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    return el.getContext('2d');
  }
  async function pixels(context) {
    const {width,height} = context.canvas;
    const bytes = context.getImageData(0,0,width,height).data;
    ensure(bytes[3] && bytes.at(-1), 'Unfilled pixels');
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2,'0')).join('');
  }
  window.liveRender = {
    open(text) {
      presentation = null;
      requestPublicOpen(new TextEncoder().encode(text));
      paint();
      ensure(presentation && !diagnosticError, 'Editor failed to render');
      return presentation.frame.scene.worldId;
    },
    async late() {
      const draws = [];
      let calls = 0;
      // Delay real browser frames beyond the quiet deadline. A late motion
      // tick must still draw motion, a late restore can yield exactly once.
      const display = {
        performance,
        clearTimeout: win.clearTimeout.bind(win),
        setTimeout: win.setTimeout.bind(win),
        requestAnimationFrame(fn) {
          calls++;
          return win.setTimeout(() => win.requestAnimationFrame(fn), 80);
        },
        cancelAnimationFrame: win.clearTimeout.bind(win)
      };
      const frames = nwCreateMapFrames(display, (moving,restoring) => {
        draws.push([moving,restoring]);
        return moving;
      });
      frames.queue(true,false,performance.now()+10);
      for (let i=0;i<200 && frames.pending();i++)
        await new Promise(r => win.setTimeout(r,25));
      ensure(!frames.pending() && calls===3 && JSON.stringify(draws)==='[[true,false],[false,true]]',
             'Late frame ordering '+JSON.stringify({calls,draws}));
      return {calls,draws};
    },
    async terrain() {
      const {frame:{scene,view},options} = presentation;
      const clean = {...options,motion:false,restoring:false,overview:false,selected:[],
                     hover:null,live:null,marquee:null,yardUI:null,presentLayer:null};
      const sizes = {
        wide: {width:1432,height:917,camera:{x:306,y:151,zoom:10}},
        small: {width:980,height:657,camera:{x:283.4,y:164,zoom:10}}
      };
      // Terrain shadows are part of the finished artwork. Compare each
      // raster origin using native painting with an empty stamp store.
      // A separate series carries the store through the display changes
      // to isolate any reuse across different backing dimensions.
      const stamps = () => ({items:new Map(),pixels:0,active:true,frame:0,refill:Infinity});
      async function native(size,mode,margin,store=stamps(),capture=true) {
        const {width,height,camera} = sizes[size];
        const [px,py] = margin==='compact' ? [64,48] :
                        margin==='full' ? [Math.ceil(width/8),Math.ceil(height/8)] : [0,0];
        const visible = surface(width,height);
        const target = surface(width+2*px,height+2*py);
        const pose = {...view,camera,width:width+2*px,height:height+2*py,dpr:1,mode};
        store.frame++;
        nwCliffStores.set(target,store);
        nwRenderPresentation(target,{scene,view:pose},px ?
          {...clean,baseOwner:capture?visible:null,detailSpan:Math.max(width,height),
           yardUI:{frame(model){return model.items;}}} : clean);
        nwCliffStores.delete(target);
        ensure(store.items.size>0,'No terrain stamps');
        visible.drawImage(target.canvas,px,py,width,height,0,0,width,height);
        return {width,height,rgba:await pixels(visible)};
      }
      const shared = stamps();
      const wide = await native('wide','artistic','compact',shared);
      const reused = {};
      for (const mode of ['hybrid','physical'])
        reused[mode] = await native('wide',mode,'none',shared);
      const fresh = {wide,compact:await native('small','artistic','compact'),
                     full:await native('small','artistic','full')};
      for (const mode of ['hybrid','physical'])
        fresh[mode] = await native('wide',mode,'none');
      const cold = {};
      for (const label of ['small','hybrid','physical']) {
        const {width,height,camera} = sizes[label==='small'?'small':'wide'];
        const mode = label==='small' ? 'artistic' : label;
        const target = surface(width,height);
        nwCameraPresentation(target,{scene,view:{...view,camera,width,height,dpr:1,mode}},
                             {...clean,allowPreview:true});
        clearTimeout(nwAtlases.get(target)?.timer);
        cold[label] = {width,height,rgba:await pixels(target)};
        ensure(cold[label].rgba===fresh[label==='small'?'full':label].rgba,
               'Cold camera disagrees with native '+label);
      }
      // A restore renders the complete frame in one pass. The earlier
      // editor captured an intermediate terrain image, which can round
      // translucent pixels differently in Chromium. Use the sealed native
      // painter and the same warmed cliff budget for both comparisons.
      const drag = {};
      sizes.newDrag = {width:1432,height:917,camera:{x:373.5,y:171,zoom:10}};
      for (const capture of [true,false]) {
        const warm = stamps();
        const start = await native('wide','artistic','compact',warm);
        ensure(start.rgba===wide.rgba,'Different initial cliff stamps');
        warm.refill = 1;
        drag[capture?'captured':'direct'] = await native('newDrag','artistic','compact',warm,capture);
      }
      return {sizes,fresh,reused,cold,drag};
    },
    async compare() {
      const {frame:{scene,view},options} = presentation;
      const clean = {...options,allowPreview:true,motion:false,restoring:false,
                     live:null,selected:[],hover:null,marquee:null,yardUI:null,
                     overview:false,presentLayer:null};
      const samples = [];
      for (const [width,height,dpr,x,y,zoom] of [
        [480,320,1,2,4,10], [400,280,1.5,3.25,3.75,12], [512,360,2,11,5,8]
      ]) {
        const camera = {x,y,zoom};
        const pose = {scene,view:{...view,width,height,dpr,camera}};
        const w = width*dpr, h = height*dpr;
        const target = surface(w,h);
        target.setTransform(dpr,0,0,dpr,0,0);
        nwCameraPresentation(target,pose,clean);
        const atlas = nwAtlases.get(target), still = nwCameraStill.get(target);
        ensure(atlas?.captures===1 && still?.padded && still.ratio===dpr, 'No cold capture');
        const px = Math.ceil(w/8), py = Math.ceil(h/8);
        ensure(still.surface.width===w+2*px && still.surface.height===h+2*py,'Padding');
        // Independent full pass in the identical raster space. No atlas,
        // still or camera compositing path is used to produce the oracle.
        const all = surface(w+2*px,h+2*py), crop = surface(w,h);
        all.setTransform(dpr,0,0,dpr,0,0);
        nwRenderPresentation(all,{scene,view:{...pose.view,width:(w+2*px)/dpr,height:(h+2*py)/dpr}},
          {...clean,detailSpan:Math.max(width,height),baseOwner:crop,
           yardUI:{frame(model){return model.items;}}});
        const check = async (key,dx,dy) => {
          crop.drawImage(all.canvas,px+dx,py+dy,w,h,0,0,w,h);
          const actual = await pixels(target), expected = await pixels(crop);
          ensure(actual===expected, 'Native mismatch '+[key,width,height,dpr,actual,expected]);
          return actual;
        };
        const cold = await check('cold',0,0);
        const dx = 12, dy = 9;
        const shifted = {...camera,x:x+dx/(zoom*dpr),y:y-dy/(zoom*dpr)};
        target.clearRect(0,0,width,height);
        nwCameraPresentation(target,{scene,view:{...pose.view,camera:shifted}},clean);
        const panned = await check('pan',dx,dy);
        target.clearRect(0,0,width,height);
        nwCameraPresentation(target,pose,clean);
        const back = await check('return',0,0);
        ensure(cold!==panned && back===cold && atlas.hits===2 && atlas.captures===1,'Replay counts');
        clearTimeout(atlas.timer);
        samples.push({width,height,dpr,camera,cold,panned,back,hits:atlas.hits,captures:atlas.captures});
      }
      return samples;
    }
  };
}
