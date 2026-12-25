"""Observe the first screen, precache and transition in the offline editor."""
import argparse
import json
from pathlib import Path
import runpy
from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parent
browser = runpy.run_path(str(HERE.parent/'rco08/browser.py'))
require = browser['require']
OBSERVE = """
(() => {
  const report = window.intro = {covered:0,legacy:0,earlyMap:0};
  const visible = node => node && node.getClientRects().length &&
      getComputedStyle(node).visibility !== 'hidden';
  function frame(ms) {
    const startup = document.querySelector('#nw-startup');
    const old = document.querySelector('header h1');
    const map = document.querySelector('#nw-map');
    if (visible(old) && old.textContent.includes('New World')) report.legacy++;
    if (visible(map)) {
      if (startup) report.earlyMap++;
      if (!startup && window.editorStarts) {
        report.first = {ms,primed:map.dataset.rwPrimed,source:map.dataset.rwSource,
                        base:map.dataset.rwBase,city:document.querySelector('#nw-map-name')?.textContent};
        return;
      }
    }
    if (visible(startup) && document.querySelector('#nw-startup-status') &&
        [[1,1],[innerWidth-2,innerHeight-2],[innerWidth/2,innerHeight/2]].every(
          ([x,y])=>startup.contains(document.elementFromPoint(x,y)))) {
      report.covered++;
      report.loader ??= ms;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
"""
BLOCK = """
window.Worker = class extends Worker {
  constructor(url,options) {
    if (options?.name === 'Mappo Map Cache') {
      window.intro.denied = true;
      throw new DOMException('Worker unavailable in fixture','SecurityError');
    }
    super(url,options);
  }
};
"""


def inspect(page, row, blocked):
    page.wait_for_function('!!window.intro.first',timeout=15000)
    data = row['startup'] = page.evaluate('window.intro')
    first = data['first']
    require(data['covered'] and data['loader']<first['ms'], 'No full startup screen')
    require(not data['legacy'] and not data['earlyMap'], 'Exposed unfinished editor')
    require(first['primed']=='true' and first['city']=='High Pass', 'Opening view was not cached')
    # High Pass includes the independent crowns in its 707.678 by 548.12 m footprint.
    require(first['base']=='8192x6345', 'Wrong cache geometry')
    require(first['source']==('idle' if blocked else 'worker'), 'Missing cache source')
    require(bool(data.get('denied'))==blocked, 'Wrong worker path')
    expect(page.locator('#rel10d-tour')).to_be_hidden()
    page.wait_for_function('document.querySelector("#nw-map").dataset.rwOverview === "true"',
                           timeout=60000)
    page.locator('#nw-settings').click()
    page.locator('#nw-show-tour').check()
    expect(page.locator('#rel10d-tour')).to_be_visible()
    page.locator('#nw-show-tour').uncheck()
    expect(page.locator('#rel10d-tour')).to_be_hidden()
    page.keyboard.press('Escape')
    require(page.locator('#nw-startup').count()==0,'Loader returned after startup')
    row['overview'] = True
    row['tourControl'] = True


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--blocked',action='store_true')
    args = parser.parse_args()
    pin = json.loads((HERE.parent/'rdg06b/reference.json').read_bytes())['sha256']
    with sync_playwright() as pw:
        app = browser['launch'](pw,args.engine)
        try:
            result = browser['visit'](app,args.engine,args.html,pin,
                lambda page,row:inspect(page,row,args.blocked), OBSERVE+(BLOCK if args.blocked else ''))
        finally:
            app.close()
    with args.output.open('x') as out:
        json.dump(result,out,indent=2)
    print('PASS',args.engine,result['startup'])
