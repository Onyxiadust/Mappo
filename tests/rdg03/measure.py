"""One offline Fernford run. Record active rAF intervals or warm building-card latency."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import platform
import runpy
from uuid import uuid4

from playwright.sync_api import sync_playwright

zoom = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'rw02/zoom.py'))
require = zoom['require']


def motion(page, scenario, count, x, y):
    pan = scenario == 'pan'
    page.mouse.move(x, y)
    page.evaluate("""([pan, n]) => {
      const map = document.querySelector('#nw-map');
      const r = window.rdg = {trusted:0, samples:[]};
      map.addEventListener(pan ? 'pointermove' : 'wheel', e => {
        if(e.isTrusted && (pan ? e.buttons & 4 : e.deltaY)) r.trusted++;
      }, true);
      let last;
      function tick(t) {
        if (r.trusted && map.dataset.rwMotion === 'true') {
          if (last !== undefined) r.samples.push(t-last);
          last=t;
        } else if(last !== undefined) { r.interrupted=true; return; }
        if (r.samples.length < n) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }""", [pan, count])
    if pan:
        page.mouse.down(button='middle')
    for i in range(4*count+30):
        if pan:
            page.mouse.move(x + 6*(12-abs((i+1)%24-12)), y)
        else:
            page.mouse.wheel(0, 10 if i%24 < 12 else -10)
        page.wait_for_timeout(8)
        if page.evaluate('n => rdg.interrupted || rdg.samples.length === n', count):
            break
    if pan:
        page.mouse.up(button='middle')
    result = page.evaluate('rdg')
    require(result['trusted'] >= 2 and len(result['samples']) == count,
            'Missing trusted input or interrupted movement')
    page.wait_for_function("""() => {
      const d=document.querySelector('#nw-map').dataset;
      return d.rwMotion==='false' && d.rwRestore!=='pending';
    }""")
    return result['samples']


def opens(page, doc, count, x, y):
    house = next(e for e in doc['project']['world']['entities'] if e['kind']=='building')
    t = house['geometry']['transform']
    x += (t['x'] - 3*math.sin(t['rotation']))*20
    y -= (t['y'] + 3*math.cos(t['rotation']))*20
    samples = []
    for _ in range(count+1):
        page.mouse.move(x, y)
        page.evaluate("""id => {
          window.rdgMs = null;
          document.querySelector('#nw-map').addEventListener('pointerdown', e => {
            if(!e.isTrusted || e.button!==0) return;
            const start = performance.now();
            function visible() {
              const card = document.querySelector('#nw-editor-card');
              if(card?.getClientRects().length && document.querySelector('#nw-selected-id').textContent.trim()===id)
                requestAnimationFrame(() => window.rdgMs = performance.now()-start);
              else requestAnimationFrame(visible);
            }
            requestAnimationFrame(visible);
          }, {once:true, capture:true});
        }""", house['id'])
        page.mouse.click(x, y)
        page.wait_for_function('window.rdgMs !== null', timeout=6000)
        samples.append(page.evaluate('window.rdgMs'))
        page.locator('#nw-card-close').click()
        page.locator('#nw-editor-card').wait_for(state='hidden')
    return samples[1:]  # Unscored warmup.


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('engine', choices=['firefox','chromium'])
    ap.add_argument('scenario', choices=['pan','zoom','open'])
    ap.add_argument('html', type=Path)
    ap.add_argument('output', type=Path)
    ap.add_argument('--hz', type=float, default=60)
    ap.add_argument('--samples', type=int)
    args = ap.parse_args()
    moving = args.scenario != 'open'
    # At the saved camera scale the first building lies below the normal viewport.
    view = dict(width=1536, height=838 if moving else 1080)
    n = args.samples if args.samples is not None else (120 if moving else 20)
    require(n >= 2 and math.isfinite(args.hz) and args.hz > 0, 'Invalid samples or refresh rate')
    require(not args.output.exists(), 'Use a fresh output path')
    url = args.html.resolve().as_uri()
    digest = sha256(args.html.read_bytes()).hexdigest()
    errors = []
    with sync_playwright() as pw:
        app = zoom['browser']['launch'](pw, args.engine)
        try:
            conditions = dict(browser=args.engine, version=app.version, viewport=[view['width'],view['height']], dpr=1,
                              fixture='Fernford-'+zoom['FERNFORD'], scenario=args.scenario,
                              host=sha256(str(platform.uname()).encode()).hexdigest(),
                              cache='warm', kind='motion' if moving else 'latency')
            if moving:
                conditions['hz'] = args.hz
            with app.new_context(offline=True, service_workers='block', viewport=view, device_scale_factor=1) as ctx:
                page = ctx.new_page()
                page.on('pageerror', lambda e:errors.append(str(e)))
                page.on('request', lambda r:errors.append(r.url) if r.url != url and
                        not r.url.startswith(('blob:', 'data:')) else None)
                page.goto(url, timeout=45000)
                page.locator('#nw-startup').wait_for(state='detached', timeout=45000)
                doc = zoom['open_fernford'](page)
                page.wait_for_function("""() => {
                  const d=document.querySelector('#nw-map').dataset;
                  return d.rwOverview==='true' && d.rwPrimed==='true' && d.rwMotion==='false';
                }""", timeout=45000)
                box = page.locator('#nw-map').bounding_box()
                x, y = box['x']+box['width']/2, box['y']+box['height']/2
                samples = motion(page,args.scenario,n,x,y) if moving else opens(page,doc,n,x,y)
                require(page.evaluate('Mappo.world.getSnapshot().project') == doc['project'], 'Project changed')
        finally:
            app.close()
    require(not errors, str(errors))
    require(sha256(args.html.read_bytes()).hexdigest()==digest, 'HTML changed during measurement')
    report = dict(format='rdg-03-v1',runId=uuid4().hex,sha256=digest,conditions=conditions,
                  samplesMs=samples,failures=[])
    with args.output.open('x') as f:
        json.dump(report,f,indent=2,allow_nan=False)
        f.write('\n')
    print('Recorded',args.engine,args.scenario,n,args.output)


if __name__ == '__main__':
    main()
