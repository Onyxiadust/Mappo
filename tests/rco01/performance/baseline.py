"""Collect paired process-cold and same-page warm samples on unmodified editor bytes."""
import argparse
import hashlib
from html.parser import HTMLParser
import importlib.metadata
import json
import math
import os
from pathlib import Path
import platform
from statistics import median
import sys
from threading import Event, Thread
import time

import psutil
from playwright.sync_api import sync_playwright


REFERENCE = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
OLD_TRAILS = 'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611'
VIEW = {'width': 1280, 'height': 800}
CAMERA = {'x': 229, 'y': 5, 'zoom': 8}
TARGETS = [
    [410, 535, 'building', 'e:40a550eb0b31e5d55c277b3cf084db28:515'],
    [974, 208, 'road', 'e:40a550eb0b31e5d55c277b3cf084db28:70']
]


def digest(b):
    return hashlib.sha256(b).hexdigest()


class InlineScript(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.active = False
        self.bodies = []
        self.feed(html.decode('utf-8'))
        self.close()
        assert len(self.bodies) == 1
        self.sha = digest(self.bodies[0].replace('\r\n', '\n').replace('\r', '\n').encode())

    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            assert 'src' not in dict(attrs)
            self.active = True
            self.bodies.append('')

    def handle_data(self, data):
        if self.active:
            self.bodies[-1] += data

    def handle_endtag(self, tag):
        if tag == 'script':
            self.active = False


class ProcessMemory:
    """One Playwright instance, one browser tree. Never count Python or the driver."""
    def __init__(self, browser):
        self.root = browser
        self.samples = []
        self.done = Event()
        self.problem = None
        self.thread = Thread(target=self.monitor, daemon=True)

    def monitor(self):
        try:
            while not self.done.is_set():
                started = time.monotonic()
                kib, count = 0, 0
                for p in [self.root, *self.root.children(recursive=True)]:
                    try:
                        lines = Path(f'/proc/{p.pid}/smaps_rollup').read_text().splitlines()
                    except (ProcessLookupError, FileNotFoundError, psutil.NoSuchProcess):
                        continue
                    kib += int(next(row for row in lines if row.startswith('Pss:')).split()[1])
                    count += 1
                assert kib > 0 and count > 0, 'Missing browser memory readings'
                self.samples.append([round((started - self.start) * 1000, 1), count, kib])
                self.done.wait(.15)
        except Exception as exc:
            self.problem = exc

    def __enter__(self):
        self.start = time.monotonic()
        self.thread.start()
        return self

    def __exit__(self, *exc):
        self.done.set()
        self.thread.join()
        if self.problem:
            raise self.problem

    def peak(self):
        assert self.samples
        return round(max(r[2] for r in self.samples) / 1024, 2)


TWO_FRAMES = '() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))'
CHECK_SCRIPT = """async () => {
    if (document.scripts.length !== 1 || document.scripts[0].src) throw Error('Script count or source');
    const raw = new TextEncoder().encode(document.scripts[0].textContent);
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),
      n => n.toString(16).padStart(2,'0')).join('');
}"""
IMPORT = """async text => {
    const t = performance.now();
    Mappo.world.importArchive({text, replace:true});
    const sync = performance.now()-t;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const elapsed = performance.now()-t;
    const s = Mappo.world.getSnapshot();
    return {importMs:sync, openMs:elapsed, revision:s.revision,
            buildings:s.project.world.entities.filter(e=>e.kind==='building').length};
}"""
ARM = """([type,kind,id]) => {
  const map=document.getElementById('nw-map');
  const card=document.getElementById('nw-editor-card');
  const hovered=()=>document.getElementById('nw-hover').textContent.startsWith('Hover: '+kind);
  const selected=()=>document.getElementById('nw-entity').value===id &&
    card.dataset.mode==='object' && card.getBoundingClientRect().height>0;
  const match=type==='pointermove'?hovered:selected;
  if(match())throw Error('Target already active');
  window.rcoResponse = new Promise(resolve=>{
    window.addEventListener(type,e=>{
      if (!e.isTrusted || e.target!==map) {resolve(null); return;}
      const t=performance.now();
      function ready(){
        if (match()) requestAnimationFrame(()=>requestAnimationFrame(()=>{
          resolve(match()?performance.now()-t:null);
        }));
        else if(performance.now()-t>10000) resolve(null);
        else requestAnimationFrame(ready);
      }
      requestAnimationFrame(ready);
    },{once:true,capture:true});
    setTimeout(()=>resolve(null),15000);
  });
}"""


def exercise(page, text, name):
    page.mouse.move(8, 8)
    result = page.evaluate(IMPORT, text)
    assert result['buildings'] == 107 and page.locator('#nw-map-name').text_content() == name
    for (x, y, kind, entity), label in zip(TARGETS, ['open', 'switch']):
        for event, metric in [('pointermove', label+'HoverMs'), ('pointerdown', label+'CardMs')]:
            page.evaluate(ARM, [event, kind, entity])
            if event == 'pointermove':
                page.mouse.move(x, y)
            else:
                page.mouse.down()
                page.mouse.up()
            elapsed = page.evaluate('() => window.rcoResponse')
            assert elapsed and elapsed > 0, (event, entity, 'wrong target or timeout')
            result[metric] = elapsed
        assert page.locator('#nw-entity').input_value() == entity
        assert page.locator('#nw-editor-card').is_visible()
    assert page.evaluate('Mappo.world.getSnapshot().revision') == result['revision']
    return result


def trial(driver, engine, app, script_sha, text, map_name):
    errors, workers = [], []
    options = {'executable_path': os.getenv('FIREFOX')}
    if engine.name == 'chromium':
        options = {'executable_path': os.getenv('CHROMIUM'),
                   'args': ['--disable-gpu', '--disable-dev-shm-usage']}
    browser = engine.launch(**options)
    try:
        roots = driver.children()
        assert len(roots) == 1, 'Expected one browser child of Playwright'
        root = roots[0]
        page = browser.new_page(viewport=VIEW, device_scale_factor=1, offline=True)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('crash', lambda _: errors.append('page crash'))
        page.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
        page.on('worker', lambda w: workers.append(w))
        pair = {'engine':engine.name, 'version':browser.version, 'root':root.name()}
        for state in ['cold', 'warm']:
            with ProcessMemory(root) as memory:
                if state == 'cold':
                    t = time.monotonic()
                    page.goto(app.as_uri(), timeout=120000)
                    page.evaluate(TWO_FRAMES)
                    startup = 1000 * (time.monotonic() - t)
                    assert page.url == app.as_uri() and page.evaluate(CHECK_SCRIPT) == script_sha
                page.wait_for_timeout(300)
                row = exercise(page, text, map_name)
                page.wait_for_timeout(300)
                assert not errors, errors
            if state == 'cold':
                row['startupMs'] = startup
            else:
                assert row['revision'] > pair['cold']['revision'], 'Stale map import'
            pair[state] = dict(**row, peakPssMiB=memory.peak(), samples=memory.samples)
            print(engine.name, state, {k:round(v,1) for k,v in row.items()},
                  'peak PSS', memory.peak(), flush=True)
        pair['workerStarts'] = len(workers)
        page.close()
    finally:
        browser.close()
    assert not root.is_running(), 'Browser process still running'
    return pair


def summarize(values, mib):
    mid = median(values)
    tail = sorted(values)[math.ceil(.95 * len(values))-1]
    mad = median(abs(v-mid) for v in values)
    # Flag sustained regressions beyond robust repeatability with explicit floors.
    budget = max(3 * mad, mid * (.05 if mib else .10), 8 if mib else 2)
    return {k: round(v, 3) for k, v in dict(n=len(values), median=mid, p95=tail, mad=mad,
        low=min(values), high=max(values), medianCeiling=mid+budget, p95Ceiling=tail+budget).items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('editor', type=Path)
    parser.add_argument('fixture', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--rounds', type=int, default=4)
    parser.add_argument('--sha256', default=REFERENCE)
    args = parser.parse_args()
    if not __debug__ or args.rounds<1 or platform.system()!='Linux':
        parser.error('Linux, enabled Python assertions and positive rounds required')
    app, fixture = args.editor.resolve(strict=True), args.fixture.resolve(strict=True)
    assert not args.output.exists(), 'Choose an unused output path'
    html, data = app.read_bytes(), fixture.read_bytes()
    assert digest(html)==args.sha256 and digest(data)==OLD_TRAILS
    script_sha = InlineScript(html).sha
    doc = json.loads(data)
    doc['workspace']['view']['camera'] = CAMERA
    text = json.dumps(doc, separators=(',',':'))
    result = {'format':1, 'editor':app.name, 'sha256':digest(html), 'scriptSha256':script_sha,
              'fixture':fixture.name, 'fixtureSha256':digest(data), 'camera':CAMERA,
              'importSha256':digest(text.encode()), 'viewport':VIEW, 'scale':1, 'rounds':args.rounds,
              'system':platform.platform(), 'python':platform.python_version(),
              'playwright':importlib.metadata.version('playwright'), 'psutil':psutil.__version__,
              'logicalCpus':psutil.cpu_count(), 'hostMemoryBytes':psutil.virtual_memory().total,
              'samplesColumns':['elapsedMs','processCount','pssKiB'],'trials':[], 'summary':{}}
    with sync_playwright() as pw:
        drivers = psutil.Process().children()
        assert len(drivers)==1
        engines = [pw.firefox, pw.chromium]
        for i in range(args.rounds):
            for eng in (engines if i%2==0 else engines[::-1]):
                pair = trial(drivers[0],eng,app,script_sha,text,doc['project']['world']['name'])
                result['trials'].append(dict(round=i+1, **pair))
                assert digest(app.read_bytes()) == args.sha256
        for eng in engines:
            pairs = [p for p in result['trials'] if p['engine']==eng.name]
            result['summary'][eng.name] = {
                state:{k:summarize([p[state][k] for p in pairs],k.endswith('MiB'))
                    for k in pairs[0][state] if k.endswith(('Ms','MiB'))}
                for state in ('cold','warm')}
    with args.output.open('x',encoding='utf8') as out:
        json.dump(result,out,indent=2,allow_nan=False)
        out.write('\n')


if __name__=='__main__':
    main()
