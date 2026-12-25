"""Exercise the blocked-worker fallback and let the existing atlas fill an edge."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

from zoom import browser, cycle, OBSERVE, open_fernford, PRIOR, FERNFORD, require

DENY = """window.Worker = class extends Worker {
  constructor(url, options) {
    if (options?.name === 'Mappo Map Cache')
      throw new DOMException('Worker blocked by test', 'SecurityError');
    super(url, options);
  }
}"""


def exercise(page, report):
    before = open_fernford(page)
    report['fixture'] = FERNFORD
    page.evaluate(OBSERVE)
    box = page.locator('#nw-map').bounding_box()
    page.mouse.move(box['x'] + box['width']/2, box['y'] + box['height']/2)
    page.wait_for_function("zoomProbe.state().source === 'idle'", timeout=15000)
    # Allow the 1600 ms edge preparation timer to run before reversing.
    page.wait_for_timeout(2600)
    report['preparing'] = cycle(page, 'preparing')
    page.wait_for_function('zoomProbe.state().ready', timeout=90000)
    report['zoom'] = cycle(page, 'ready')
    require(page.evaluate('Mappo.world.getSnapshot()') == before, 'Fallback changed map state')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('reference', type=Path)
    parser.add_argument('output', type=Path)
    archived = parser.add_mutually_exclusive_group()
    for version in ('rw02', 'rw03'):
        archived.add_argument('--'+version, action='store_const', const=version,
                              dest='checkpoint', help='Check the archived '+version+' preview')
    args = parser.parse_args()
    require(not args.output.exists(), 'Use a new report path')
    ref = json.loads(args.reference.read_bytes())
    tests = Path(__file__).resolve().parents[1]
    checkpoint = tests / (args.checkpoint or 'rdg06b') / 'reference.json'
    pin = json.loads(checkpoint.read_bytes())['sha256']
    with sync_playwright() as pw:
        app = browser['launch'](pw, 'chromium')
        try:
            result = browser['visit'](app, 'chromium', args.html, pin, exercise, DENY)
        finally:
            app.close()
    require(ref['passed'] and ref['baseline'] and ref['sha256'] == PRIOR and
            all(ref[k] == result[k] for k in ('fixture','browser','version')), 'Wrong reference')
    state = result['zoom']['start']
    require(state['source']=='idle' and state['ready'] and state['base']=='8192x5629',
            'Missing full idle base')
    for phase in ('preparing', 'zoom'):
        cycle_data = result[phase]
        require(cycle_data['maxGaps']==0 and cycle_data['reuse']>0, 'Incorrect fallback motion')
        require([s['frame'] for s in cycle_data['steps']] ==
                [s['frame'] for s in ref['zoom']['steps']], 'Idle edge changed cached artwork')
    result['matchedReference'] = sha256(args.reference.read_bytes()).hexdigest()
    with args.output.open('x') as out:
        json.dump(result, out, indent=2)
    print('PASS idle', state)


if __name__ == '__main__':
    main()
