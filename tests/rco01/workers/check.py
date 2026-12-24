"""Exercise actual offline workers in a supplied editor plus a missing-worker control."""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parent
RRS = HERE.parents[1] / 'rrs'
TRAILS = RRS / 'fixtures' / 'Old-Trails-RDA-15A.mappo.json'
PRESET = RRS / 'browser' / 'wildmere.json'
PLACEMENT = 'Mappo Placement'
GROUND = 'Mappo Ground'
STUDIO = 'Mappo Generation Studio'


class MissingWorker(RuntimeError):
    pass


def check(condition, reason):
    if not condition:
        raise RuntimeError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require_reply(trace, name, fields):
    check(not trace['errors'], trace['errors'])
    if not any(w['name'] == name and w['blob'] for w in trace['starts']):
        raise MissingWorker('Missing offline worker: ' + name)
    check(all(trace[key] > 0 for key in fields), 'Incomplete worker result: ' + name)


def exercise(browser, path, sha, script_sha, omit, report):
    page = browser.new_page(viewport={'width': 1432, 'height': 1000},
                            offline=True, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('request', lambda req: errors.append(req.url)
            if req.url.startswith(('http:', 'https:')) else None)
    page.set_default_timeout(90000)
    opts = {'omitPlacement': omit, 'landSeed': json.loads(PRESET.read_text())['seed']}
    page.add_init_script(script='window.workerTest = ' + json.dumps(opts) + ';\n'
                         + (HERE / 'observe.js').read_text())
    try:
        response = page.goto(path.as_uri())
        check(page.url == path.as_uri(), 'Unexpected document URL')
        # Firefox may omit a network response for file URLs. Hash the script
        # actually loaded in each isolated page in addition to the staged file.
        report['loadedScriptSha256'] = page.evaluate("""async () => {
          const scripts = document.scripts;
          if (scripts.length !== 1 || scripts[0].src) throw Error('Expected one inline script');
          const bytes = new TextEncoder().encode(scripts[0].textContent);
          return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
                            x => x.toString(16).padStart(2, '0')).join('');
        }""")
        check(report['loadedScriptSha256'] == script_sha, 'Loaded inline script hash mismatch')
        check(digest(path.read_bytes()) == sha, 'Staged file changed')
        if browser.browser_type.name == 'chromium':
            report['responseSha256'] = digest(response.body())
            check(report['responseSha256'] == sha, 'Loaded document hash mismatch')
        page.get_by_role('button', name='Add to map', exact=True).click()
        page.locator('#nw-add-building').click()
        page.mouse.move(412, 440)
        tip = page.locator('#nw-placement-tip')
        page.wait_for_function("""() => {
            const t = document.querySelector('#nw-placement-tip');
            return !t.hidden && (t.dataset.state === 'valid' ||
                t.textContent === 'Click to check and place');
        }""")
        report['placementTip'] = tip.inner_text()
        trace = page.evaluate('workerTrace')
        if omit:
            check(trace['omitted'] == [PLACEMENT], 'Placement constructor was not suppressed')
            check(not trace['previews'] and report['placementTip'] == 'Click to check and place',
                  'Expected placement fallback absent')
            try:
                require_reply(trace, PLACEMENT, ['previews'])
            except MissingWorker as exc:
                report['caught'] = str(exc)
                return
            raise RuntimeError('The missing worker control incorrectly passed')
        require_reply(trace, PLACEMENT, ['previews'])
        expect(tip).to_have_attribute('data-state', 'valid')
        page.keyboard.press('Escape')

        page.locator('#nw-open').set_input_files(TRAILS)
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        discard = page.locator('#nw-replace-discard')
        if discard.is_visible():
            discard.click()
        expect(page.locator('#nw-map-name')).to_have_text(
            json.loads(TRAILS.read_text())['project']['world']['name'])
        page.mouse.move(825, 600)
        page.mouse.down(button='middle')
        page.mouse.move(150, 800, steps=6)
        # The ground worker is scheduled after motion quiets, before release.
        page.wait_for_timeout(750)
        page.mouse.up(button='middle')
        if not page.evaluate('workerTrace.tiles'):
            page.mouse.move(580, 616)
            for _ in range(10):
                page.mouse.wheel(0, 65)
        page.wait_for_function('workerTrace.tiles > 0', timeout=30000)
        require_reply(page.evaluate('workerTrace'), GROUND, ['tiles'])

        page.locator('#nw-generation-studio').click()
        page.locator('#earth-file').set_input_files(PRESET)
        page.locator('#earth-use:enabled').wait_for(timeout=210000)
        check(not page.locator('#studio-feedback').is_visible(), 'Studio showed a warning')
        require_reply(page.evaluate('workerTrace'), STUDIO, ['terrain', 'regional'])
        report['studioReady'] = True
    finally:
        try:
            report['trace'] = page.evaluate('workerTrace')
            report['errors'] = errors
            check(not report['trace']['errors'] and not errors, 'Browser or worker error')
        finally:
            page.close()


def run(args, report):
    original = args.html.resolve()
    data = original.read_bytes()
    report.update(candidate=original.name, browser=args.browser, bytes=len(data),
                  sha256=digest(data), positive={}, missingWorker={})
    check(report['sha256'] == args.sha256, 'Candidate digest mismatch')
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>', data.decode('utf-8'), re.I | re.S)
    check(len(scripts) == 1, 'Expected one script in source')
    script_sha = digest(scripts[0].replace('\r\n', '\n').replace('\r', '\n').encode())
    report['scriptSha256'] = script_sha
    check(digest(TRAILS.read_bytes()) == 'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611',
          'Old Trails fixture changed')
    check(digest(PRESET.read_bytes()) == 'deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de',
          'Wildmere preset changed')
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        # One byte-identical copy with no neighboring artifacts. Each page has its own context.
        path = Path(tmp).resolve() / 'index.html'
        path.write_bytes(data)
        options = {'executable_path': os.getenv(args.browser.upper())}
        if args.browser == 'chromium':
            options['args'] = ['--disable-gpu', '--disable-dev-shm-usage']
        browser = getattr(pw, args.browser).launch(**options)
        report['version'] = browser.version
        try:
            exercise(browser, path, args.sha256, script_sha, False, report['positive'])
            exercise(browser, path, args.sha256, script_sha, True, report['missingWorker'])
        finally:
            browser.close()
        check(path.read_bytes() == data == original.read_bytes(), 'Editor changed during checks')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('--browser', choices=['chromium', 'firefox'], required=True)
    parser.add_argument('--sha256', required=True)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    if args.output and (args.output.exists() or args.output.suffix != '.json'):
        parser.error('Use a new .json report path')
    report = {'ok': False}
    try:
        run(args, report)
        report['ok'] = True
    finally:
        result = json.dumps(report, indent=2)
        print(result)
        if args.output:
            with args.output.open('x', encoding='utf-8') as stream:
                stream.write(result + '\n')
