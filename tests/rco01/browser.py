"""Compare both unmodified offline editors in the same browser, in isolated contexts."""
import argparse
import hashlib
import importlib.util
import io
import json
import os
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

RRS = Path(__file__).resolve().parents[1]/'rrs'
REF = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
digest = lambda data: hashlib.sha256(data).hexdigest()

def load_test():
    path = RRS/'browser/editor.py'
    assert digest(path.read_bytes()) == '508f3c4b0c9ac2283feccabdd719fb14acf8f82ad2694edbf4c7ec670e74e7af'
    spec = importlib.util.spec_from_file_location('rrs_ui', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.exercise

def run(app, expected, browser, exercise):
    data = app.read_bytes()
    assert digest(data) == expected
    with TemporaryDirectory() as tmp:
        folder = Path(tmp).resolve()
        candidate = folder/'editor.html'
        candidate.write_bytes(data)
        page = browser.new_page(viewport={'width':1440,'height':900}, device_scale_factor=1,
                                accept_downloads=True,offline=True)
        capture = io.StringIO()
        try:
            with redirect_stdout(capture):
                exercise(page, folder, candidate, RRS/'fixtures/Wayfarers-RDA-17.mappo.json')
            assert page.url == candidate.as_uri()
            script = page.evaluate("""() => {
              if(document.scripts.length!==1 || document.scripts[0].src)throw Error('Expected one inline script');
              return document.scripts[0].textContent;
            }""")
            assert script.encode() in data.replace(b'\r\n',b'\n')
            assert data == candidate.read_bytes() == app.read_bytes()
            events = capture.getvalue().splitlines()
            assert len(events)==5 and all(line.startswith('PASS ') for line in events), events
            saves = {}
            for name in ['initial','adjusted','inserted','undone','redone']:
                doc = json.loads((folder/(name+'.mappo.json')).read_bytes())
                # The seeded Studio world has fresh identities. Its reopen is checked by exercise.
                values = {k:doc.get(k) for k in ['project','canvas','palette','scatter']}
                saves[name]=digest(json.dumps(values,sort_keys=True,separators=(',',':')).encode())
            return {'file':app.name,'sha256':digest(data),'scriptSha256':digest(script.encode()),
                    'actions':events,'wayfarersSavedContent':saves}
        finally:
            page.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('browser',choices=['chromium','firefox'])
    parser.add_argument('reference',type=Path)
    parser.add_argument('candidate',type=Path)
    parser.add_argument('expected')
    parser.add_argument('report',type=Path)
    args=parser.parse_args()
    if not __debug__ or args.report.exists() or args.reference.samefile(args.candidate):
        parser.error('Enable assertions and provide two distinct files plus a new report path')
    exercise=load_test()
    with sync_playwright() as pw:
        options={'executable_path':os.getenv(args.browser.upper())}
        if args.browser=='chromium':
            options['args']=['--disable-gpu','--disable-dev-shm-usage']
        browser=getattr(pw,args.browser).launch(**options)
        try:
            a=run(args.reference,REF,browser,exercise)
            print('PASS reference',a['actions'])
            b=run(args.candidate,args.expected,browser,exercise)
            print('PASS candidate',b['actions'])
            assert a['actions']==b['actions'], 'View samples or generated entity counts changed'
            assert a['wayfarersSavedContent']==b['wayfarersSavedContent'], 'Wayfarers save mismatch'
            with args.report.open('x') as out:
                json.dump(dict(browser=args.browser,version=browser.version,reference=a,candidate=b,passed=True),
                          out,indent=2)
                out.write('\n')
        finally:
            browser.close()
