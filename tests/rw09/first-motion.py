"""Compare the first real drag and wheel gesture after the overview arrives.

Time until the first moving draw returns, never screenshot or read pixels in
that interval. Record full padded-surface fills independently of elapsed time.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright

TESTS = Path(__file__).resolve().parents[1]
ZOOM = runpy.run_path(str(TESTS / 'rw02/zoom.py'))
BROWSER = ZOOM['browser']
require = BROWSER['require']
VIEWPORT = dict(width=3840, height=1440)

PROBE = r"""
(() => {
 const perf = () => performance.now();
 const map = () => document.getElementById('nw-map');
 const status = () => {
    const c = map();
    return {width:c.width, height:c.height, zoom:parseFloat(document.getElementById('nw-zoom').textContent),
      ...c.dataset};
 };
 let run = null;
 const preparations = [];
 const fill = CanvasRenderingContext2D.prototype.fillRect;
 CanvasRenderingContext2D.prototype.fillRect = function(x,y,w,h) {
   if (!this.canvas.id && x===0 && y===0 && w===this.canvas.width && h===this.canvas.height && w>1800) {
      const c=map();
      if(c) {
        // The navigation buffer currently uses 1.5x margins and a 4M budget.
        const ratio=Math.min(1,Math.sqrt(4000000/(c.width*c.height*2.25)),5400/Math.max(c.width,c.height));
        if (w===Math.ceil(c.width*ratio*1.5) && h===Math.ceil(c.height*ratio*1.5))
          preparations.push({at:perf(),w,h,moving:c.dataset.rwMotion==='true'});
      }
   }
   return fill.apply(this, arguments);
 };
 const raf = window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame = cb => raf(function(t) {
    const r=run;
    if (!r || r.input===null || r.settled!==null) return cb.call(this,t);
    const start=perf(), count=preparations.length;
    try { return cb.call(this,t); }
    finally {
      const end=perf(), moving=map().dataset.rwMotion==='true';
      if (moving && String(cb).includes('frame!==ticket')) {
        r.frames.push({startMs:start-r.input, endMs:end-r.input,
                       callbackMs:end-start, fills:preparations.length-count});
      } else if (!moving && r.frames.length) {
        r.settled={startMs:start-r.input,endMs:end-r.input,callbackMs:end-start};
      }
    }
 });
 for (const name of ['pointermove','wheel']) {
   addEventListener(name,e=>{
     const r=run;
     if (!r || e.target!==map() || !e.isTrusted ||
         (r.gesture==='pan' ? name!=='pointermove'||!(e.buttons&4) : name!=='wheel'||e.deltaY<=0)) return;
     if(r.input===null) r.input=perf();
     r.trusted++;
   },true);
 }
 window.firstMotion={
    arm(gesture) {run={gesture,initial:status(),input:null,trusted:0,frames:[],settled:null};},
    done() {return !!run?.settled;},
    finish() {
      const captured=run;run=null;
      return {...captured, final:status(), preparations:preparations.splice(0)};
    }
 };
})();
"""


def exercise(page, label, gesture, baseline):
    box = page.locator('#nw-map').bounding_box()
    x = box['x'] + box['width'] * .58
    y = box['y'] + box['height'] * .56
    page.mouse.move(x, y)
    page.wait_for_function("document.getElementById('nw-map').dataset.rwOverview==='true'", timeout=55000)
    page.wait_for_timeout(320)
    page.evaluate('g=>firstMotion.arm(g)', gesture)
    if gesture == 'pan':
        page.mouse.down(button='middle')
        for dx in (12, 24, 36, 48, 60):
            page.mouse.move(x+dx, y)
            page.wait_for_timeout(38)
        page.wait_for_timeout(95)
        page.mouse.up(button='middle')
    else:
        page.mouse.wheel(0, 115)
    page.wait_for_function('firstMotion.done()', timeout=30000)
    d = page.evaluate('firstMotion.finish()')
    initial = d['initial']
    require(initial['width']*initial['height']>5000000 and initial['rwOverview']=='true'
            and initial['rwMotion']=='false', 'Expected an idle wide view after the overview')
    require(d['trusted']==(5 if gesture=='pan' else 1) and d['frames'], 'Missing trusted camera movement')
    require(d['final']['rwMotion']=='false', 'Unfinished camera gesture')
    require((d['final']['zoom'] < initial['zoom']) == (gesture=='zoom'), 'Wrong camera scale')
    d['movingFills'] = sum(r['fills'] for r in d['frames'])
    print(label, gesture, 'primed', initial['rwPrimed'], 'frames',len(d['frames']),
          'ms to first draw',round(d['frames'][0]['endMs'],1),
          'first callback ms',round(d['frames'][0]['callbackMs'],1),
          'moving fills',d['movingFills'], flush=True)
    if not baseline:
        require(initial['rwPrimed']=='true', 'Missing padded preview')
        require(d['movingFills']==0, 'Rebuilt padded preview while moving')
    return d


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('engine',choices=['chromium'])
    ap.add_argument('html',type=Path)
    ap.add_argument('output',type=Path)
    previous = ap.add_mutually_exclusive_group()
    previous.add_argument('--baseline',action='store_true')
    previous.add_argument('--rw09',action='store_true')
    previous.add_argument('--rw10',action='store_true')
    previous.add_argument('--rw11',action='store_true')
    previous.add_argument('--rw12',action='store_true')
    previous.add_argument('--rw13',action='store_true')
    previous.add_argument('--rw14',action='store_true')
    args = ap.parse_args()
    version = next((k for k in ('rw09','rw10','rw11','rw12','rw13','rw14') if getattr(args,k)), 'rw08' if args.baseline else None)
    pin = runpy.run_path(str(TESTS/'current_preview.py'))['preview_pin'](version)
    require(sha256(args.html.read_bytes()).hexdigest()==pin,'Wrong editor')
    require(not args.output.exists(), 'Use a fresh output path')
    errors=[]
    with sync_playwright() as pw:
        browser=BROWSER['launch'](pw,args.engine)
        report=dict(engine=args.engine,version=browser.version,viewport=VIEWPORT,sha256=pin,results={})
        try:
            for gesture in ('pan','zoom'):
                with browser.new_context(offline=True,service_workers='block',viewport=VIEWPORT,device_scale_factor=1) as context:
                    page=context.new_page()
                    page.on('pageerror', lambda e:errors.append(str(e)))
                    page.add_init_script(script=PROBE)
                    url = args.html.resolve().as_uri()
                    page.on('request', lambda r: errors.append(r.url) if r.url!=url and
                            not r.url.startswith(('blob:', 'data:')) else None)
                    response = page.goto(url, timeout=60000)
                    require(page.url == url and sha256(response.body()).hexdigest() == pin, 'Wrong navigation')
                    page.locator('#nw-startup').wait_for(state='detached',timeout=60000)
                    for name in ('High Pass','Fernford'):
                        if name=='Fernford':
                            ZOOM['open_fernford'](page)
                        require(page.locator('#nw-map-name').inner_text().strip()==name,'Wrong map')
                        report['results'][name+' '+gesture]=exercise(page,name,gesture,args.baseline)
                        require(not errors,str(errors))
        finally:
            browser.close()
    report['passed']=True
    with args.output.open('x') as f:
        json.dump(report,f,indent=2)
    print('PASS',args.output)


if __name__=='__main__':
    main()
