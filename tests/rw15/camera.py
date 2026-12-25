"""Compare RW-14 and RDG-06B camera behavior across the change in tree artwork."""
import argparse
import json
from pathlib import Path
import runpy
from playwright.sync_api import sync_playwright

test = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'rw10/settle.py'))
require = test['require']
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('engine', choices=['firefox','chromium'])
parser.add_argument('html', type=Path)
parser.add_argument('prior', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
prior = json.loads(args.prior.read_bytes())
require(prior['sha256'] == test['pin']('rw14') and prior['passed'], 'Wrong camera history')
pin = test['digest'](args.html)
require(pin == test['pin']('rdg06b'), 'Wrong editor')
url = args.html.resolve().as_uri()
errors = []
report = dict(browser=args.engine, sha256=pin, reference=test['digest'](args.prior), results={},
              errors=errors, baseline=False)
with sync_playwright() as pw:
    app = test['BROWSER']['launch'](pw, args.engine)
    try:
        report['version'] = app.version
        require(all(prior[k]==report[k] for k in ('browser','version')), 'Wrong historical browser')
        for size,(w,h) in test['SIZES'].items():
            with app.new_context(offline=True, service_workers='block', viewport=dict(width=w,height=h),
                                 device_scale_factor=1) as ctx:
                page=ctx.new_page()
                page.on('pageerror', lambda e:errors.append(str(e)))
                page.on('request',lambda r:errors.append(r.url) if r.url!=url and
                        not r.url.startswith(('blob:','data:')) else None)
                page.goto(url, timeout=45000)
                page.locator('#nw-startup').wait_for(state='detached',timeout=45000)
                for name in ('High Pass','Fernford'):
                    k=size+' '+name
                    before=prior['results'][k]
                    result=report['results'][k]=test['exercise'](page,name,False)
                    require(not errors,str(errors))
                    require(result.get('selection')==before.get('selection'), 'Selection changed')
                    for label,step in result['steps'].items():
                        prev=before['steps'][label]
                        require(step['after']['restore']==prev['after']['restore'], 'Restore changed')
                        if name=='Fernford':
                            require(step['after']['zoom']==prev['after']['zoom'], 'Fixed camera changed')
                        # High Pass fits the new map bounds. Fernford preserves its camera.
                        # Keep both frame digests since the actual trees are new artwork.
                        step['priorFrame']=prev['frame']
                        step['samePixels']=step['frame']==prev['frame']
    finally:
        app.close()
report['passed']=True
with args.output.open('x') as out:
    json.dump(report,out,indent=2)
print('PASS',args.output)
