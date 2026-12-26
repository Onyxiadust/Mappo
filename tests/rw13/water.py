"""Browser half of water.cjs. Run the compiled, pinned renderer in an empty offline document."""
import json
from pathlib import Path
import runpy
import sys
import tempfile
from playwright.sync_api import sync_playwright

launch = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'rco08/browser.py'))['launch']
run = """async ({code,exercise})=>{
 const api = new Function(code)();
 const digest = async pixels=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)),
    b=>b.toString(16).padStart(2,'0')).join('');
 return (new Function('return ('+exercise+')'))()(api,()=>document.createElement('canvas'),digest);
}"""
if __name__ == '__main__':
    source = json.load(sys.stdin)
    results = {}
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        path = Path(tmp)/'blank.html'
        path.write_text('<!doctype html><title>Water test</title>')
        for engine in ('chromium','firefox'):
            b = launch(pw, engine)
            try:
                page = b.new_page(offline=True,service_workers='block')
                page.goto(path.as_uri())
                results[engine] = dict(version=b.version, **page.evaluate(run, source))
            finally:
                b.close()
    print(json.dumps(results))
