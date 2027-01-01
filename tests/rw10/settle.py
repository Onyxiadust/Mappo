"""Offline camera redraw, exact settled pixels and interruption during worker paint.

Record a same-browser reference with --baseline on RW-09. Verify each
subsequent build with --reference PATH to its verified predecessor.
Use --rw10 through --rw14 for the archived comparisons. The default verifies
the current preview against RW-14. No editor hooks or worker results are replaced.
"""
import argparse
from hashlib import sha256
import json
from math import cos, exp, sin
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright

TESTS = Path(__file__).resolve().parents[1]
ZOOM = runpy.run_path(str(TESTS / 'rw02/zoom.py'))
BROWSER = ZOOM['browser']
require = BROWSER['require']
SIZES = {'wide': (3840, 1440), 'normal': (1536, 838)}
OBSERVE = """() => {
  const map=document.querySelector('#nw-map');
  const state=()=>({
    zoom:parseFloat(document.querySelector('#nw-zoom').textContent),
    moving:map.dataset.rwMotion==='true', restore:map.dataset.rwRestore,
    applied:Number(map.dataset.rwApplied||0), discarded:Number(map.dataset.rwDiscarded||0),
    layer:!!document.querySelector('.nw-camera-layer')
  });
  let run=null, last;
  const now=()=>performance.now();
  function tick(t) {
    if(run && run.pending!==null && run.finished===null){
      run.ticks++;
      run.maxGap=Math.max(run.maxGap,now()-last);
      last=now();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  function record(){
    if(!run)return;
    const s=state(), elapsed=now()-run.start;
    run.events.push({...s, ms:elapsed});
    if(s.moving && run.first===null)run.first=elapsed;
    if(s.restore==='pending' && run.pending===null){run.pending=elapsed;last=now();}
    if(run.first!==null && !s.moving && s.restore!=='pending' && run.finished===null){
      if(run.pending!==null)run.maxGap=Math.max(run.maxGap,now()-last);
      run.finished=elapsed;
    }
  }
  new MutationObserver(record).observe(map,{attributes:true,attributeFilter:
    ['data-rw-restore','data-rw-motion','data-rw-applied','data-rw-discarded']});
  for(const key of ['wheel','pointermove'])map.addEventListener(key,e=>{
    if(run && e.isTrusted && (e.type==='wheel'||e.buttons&4)){
      run.input=now()-run.start;
      run.trusted++;
    }
  },true);
  window.redraw={
    arm(){run={start:now(),before:state(),first:null,pending:null,finished:null,
        trusted:0,ticks:0,maxGap:0,events:[]};},
    get run(){return run;},
    state,
    done(){const s=state();return run.first!==null && !s.moving && !s.layer &&
        !['motion','pending'].includes(s.restore);},
    finish(){const r=run;run=null;return {...r,after:state()};}
  };
}"""


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


pin = runpy.run_path(str(TESTS/'current_preview.py'))['preview_pin']


def check_click(page, box, doc):
    # The drag put (0,0) 60 screen pixels to the right at 20 px/m.
    # At the last wheel pose the camera is still centred on (-3,0).
    house = next(e for e in doc['project']['world']['entities'] if e['kind']=='building')
    t = house['geometry']['transform']
    z = 20 * exp(-.23)
    x = t['x'] - 3*sin(t['rotation'])
    y = t['y'] + 3*cos(t['rotation'])
    page.mouse.click(box['x']+box['width']/2 + (x+3)*z, box['y']+box['height']/2 - y*z)
    page.locator('#nw-editor-card').wait_for(state='visible', timeout=6000)
    selected = page.locator('#nw-selected-id').text_content()
    require(house['id'] in selected, 'Wrong building selected after redraw: '+selected)
    return house['id']


def interrupt(page, canvas, previous):
    # Both destinations are new. If the original worker response sneaks in
    # before its replacement, the application count advances twice.
    page.evaluate('redraw.arm()')
    page.mouse.wheel(0, 90)
    page.wait_for_function("redraw.state().restore==='pending'", polling=1, timeout=10000)
    page.mouse.wheel(0, 65)
    page.wait_for_function('redraw.done() && redraw.run.trusted===2', timeout=20000)
    run = page.evaluate('redraw.finish()')
    before, after = run['before'], run['after']
    require(after['applied']==before['applied']+1 and after['discarded']>before['discarded'],
            'A superseded redraw was not discarded '+str(run))
    require(after['restore']=='ready' and abs(after['zoom']-before['zoom']*exp(-.31))<.012,
            'Wrong destination after interruption')
    resumed = next((s for s in run['events'] if s.get('restore')=='motion'
                    and s['ms']>=run['input'] and s['discarded']>before['discarded']), None)
    require(resumed and resumed['applied']==before['applied'], 'No movement before the worker returned')
    run['resumeMs'] = resumed['ms']-run['input']
    require(canvas.evaluate(BROWSER['FRAME'])!=previous, 'Stale frame after interrupted redraw')
    page.evaluate('redraw.arm()')
    page.mouse.wheel(0, -155)
    page.wait_for_function('redraw.done()', timeout=15000)
    returned = page.evaluate('redraw.finish()')
    require(returned['after']['restore']=='reuse' and canvas.evaluate(BROWSER['FRAME'])==previous,
            'Returning after the interrupted zoom did not restore the exact cached artwork')
    print('Interrupted zoom resumed in', round(run['resumeMs']), 'ms', flush=True)
    return run


def exercise(page, name, baseline):
    doc = ZOOM['open_fernford'](page) if name=='Fernford' else page.evaluate('Mappo.world.getSnapshot()')
    require(page.locator('#nw-map-name').inner_text().strip()==name, 'Wrong map')
    canvas = page.locator('#nw-map')
    box = canvas.bounding_box()
    x, y = box['x']+box['width']/2, box['y']+box['height']/2
    page.mouse.move(x-60, y)
    page.wait_for_function("document.querySelector('#nw-map').dataset.rwPrimed==='true'", timeout=45000)
    page.evaluate(OBSERVE)
    steps = {}
    for label, delta in [('pan', 0), ('out', 115), ('in', -185), ('repeat', 185)]:
        page.evaluate('redraw.arm()')
        if delta:
            page.mouse.wheel(0, delta)
        else:
            page.mouse.down(button='middle')
            page.mouse.move(x, y, steps=4)
            page.wait_for_function('redraw.state().moving',timeout=5000)
            page.mouse.up(button='middle')
        page.wait_for_function('redraw.done()', timeout=20000)
        step = steps[label] = page.evaluate('redraw.finish()')
        step['frame'] = canvas.evaluate(BROWSER['FRAME'])
        require(step['trusted'] and step['first'] is not None, 'Missing trusted gesture')
        before, after = step['before']['zoom'], step['after']['zoom']
        require(abs(after-before*exp(-.002*delta))<.013, 'Unexpected scale')
        print(name, label, step['after'].get('restore'), step['frame']['rgba'][:14],
              'elapsed ms', round(step['finished']), 'max pending gap', round(step['maxGap']), flush=True)
    require(steps['pan']['frame']!=steps['out']['frame'], 'No change after zoom')
    result = {'steps': steps}
    require(steps['out']['frame']==steps['repeat']['frame'], 'Zoom changed on returning')
    if not baseline:
        require(steps['out']['pending'] is not None and steps['out']['ticks']>0 and
                steps['out']['after']['restore']=='ready', 'New zoom never yielded to the browser')
        require(steps['repeat']['after']['restore']=='reuse', 'Repeat zoom missed the cache')
        if name=='High Pass' and box['width']>3000:
            result['interrupt'] = interrupt(page,canvas,steps['repeat']['frame'])
    if name=='Fernford':
        result['selection'] = check_click(page, box, doc)
    require(page.evaluate('Mappo.world.getSnapshot()') == doc, 'Camera input changed saved data')
    return result


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('engine',choices=['chromium'])
    ap.add_argument('html', type=Path)
    ap.add_argument('output', type=Path)
    ap.add_argument('--size', choices=(*SIZES,'both'),default='both')
    archived = ap.add_mutually_exclusive_group()
    archived.add_argument('--rw10',action='store_true',help='Verify archived RW-10 against RW-09')
    archived.add_argument('--rw11',action='store_true',help='Verify archived RW-11 against RW-10')
    archived.add_argument('--rw12',action='store_true',help='Verify archived RW-12 against RW-11')
    archived.add_argument('--rw13',action='store_true',help='Verify archived RW-13 against RW-12')
    archived.add_argument('--rw14',action='store_true',help='Verify archived RW-14 against RW-13')
    archived.add_argument('--rw15',action='store_true',help='Verify archived RW-15 against RW-14')
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--current',action='store_true',help='Check the verified current preview independently')
    mode.add_argument('--baseline',action='store_true')
    mode.add_argument('--reference',type=Path)
    args=ap.parse_args()
    require(not args.output.exists(), 'Use a fresh report path')
    versions = {'rw10':'rw09', 'rw11':'rw10', 'rw12':'rw11', 'rw13':'rw12', 'rw14':'rw13', 'rw15':'rw14', 'rdg06':'rw14', 'rdg06b':'rw14', 'rdg07':'rw14', 'rdg08':'rw14', None:'rw14'}
    candidate = next((k for k in versions if k and getattr(args,k,False)), None)
    require(not args.baseline or candidate is None, 'Use --reference for archived comparisons')
    require(not args.current or candidate is None, 'Current checks cannot select archived versions')
    prior = versions[candidate]
    expected=pin('rw09' if args.baseline else candidate)
    require(digest(args.html)==expected, 'Wrong build')
    url=args.html.resolve().as_uri()
    errors=[]
    with sync_playwright() as pw:
        app=BROWSER['launch'](pw,args.engine)
        report=dict(browser=args.engine, version=app.version, sha256=expected, baseline=args.baseline, results={})
        try:
            for size,(w,h) in SIZES.items():
                if args.size not in ('both',size):
                    continue
                with app.new_context(offline=True, service_workers='block', viewport=dict(width=w,height=h),
                                     device_scale_factor=1) as ctx:
                    page=ctx.new_page()
                    page.on('pageerror', lambda e:errors.append(str(e)))
                    page.on('request',lambda r:errors.append(r.url) if r.url!=url and
                            not r.url.startswith(('blob:','data:')) else None)
                    response = page.goto(url,timeout=45000)
                    require(page.url == url and sha256(response.body()).hexdigest() == expected, 'Wrong navigation')
                    page.locator('#nw-startup').wait_for(state='detached',timeout=45000)
                    for name in ('High Pass','Fernford'):
                        report['results'][size+' '+name]=exercise(page,name,args.baseline)
                        require(not errors,str(errors))
        finally:
            app.close()
    if args.reference:
        ref=json.loads(args.reference.read_bytes())
        require(ref['baseline']==args.rw10 and ref['passed'] and ref['sha256']==pin(prior) and
                all(ref[k]==report[k] for k in ('browser','version')), 'Invalid '+prior+' reference')
        if not args.rw10:
            require(len(ref.get('reference',''))==64, 'Expected verified '+prior+' comparison')
        for key, row in report['results'].items():
            for label, step in row['steps'].items():
                require(step['frame']==ref['results'][key]['steps'][label]['frame'],
                        prior+' pixel mismatch: '+key+' '+label)
        report['reference']=digest(args.reference)
    if args.current and args.size in ('wide','both'):
        require('interrupt' in report['results']['wide High Pass'], 'Missing interruption')
    report['passed']=True
    with args.output.open('x') as file:
        json.dump(report,file,indent=2)
    print('PASS',args.output)


if __name__=='__main__':
    main()
