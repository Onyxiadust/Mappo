"""Exercise the original High Pass controls on the current preview."""
import argparse
import json
from pathlib import Path
import runpy
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
prior=runpy.run_path(str(here.parent/'rw14/trees.py'))
browser=prior['BROWSER']
def check(page, report):
    with page.expect_download() as event:
        page.locator('#nw-save').click()
    doc=json.loads(event.value.path().read_bytes())
    plants=doc['canvas']['decorations']
    report['shrubs']=sum(r['kind']=='shrub' for r in plants)
    prior['require'](len(plants)==len({(r['x'],r['y']) for r in plants})==227
                     and report['shrubs']==53 and not doc.get('scatter'), 'Unexpected High Pass planting')
    prior['check'](page,report,False)

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('engine',choices=['firefox','chromium'])
parser.add_argument('html',type=Path)
parser.add_argument('output',type=Path)
args=parser.parse_args()
pin=json.loads((here.parent/'rdg06b/reference.json').read_bytes())['sha256']
with sync_playwright() as pw:
    app=browser['launch'](pw,args.engine)
    try:
        report=browser['visit'](app,args.engine,args.html,pin,check)
    finally:
        app.close()
with args.output.open('x') as f:
    json.dump(report,f,indent=2)
print('PASS High Pass trees and shrubs',args.engine)
