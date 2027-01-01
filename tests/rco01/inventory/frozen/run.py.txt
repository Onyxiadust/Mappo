"""Paired, offline RV4 navigation and RV5 pointer checks. Read README.md for scope."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
import time

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ARCHIVE = 'cc1eaec0656c092d9d19e2e389f6c098bf0be4ec9605f9fc11a87237cd8e5b33'
CASES = {
    'old': ('Old-Trails-RDA-15A', [229, 5, 8], 107, 'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611'),
    'west': ('Westmarch-RV5-06', [-575, 540, 5], 894, '6eafa0929da5e766c8ed3b8e71acec71df2b83d5d3662cb745df8466570506ed'),
}


def instrument(filename, target):
    src = filename.read_text(encoding='utf-8')
    anchor = ' starting=false;'
    assert src.count(anchor) == 1
    probe = (HERE / 'probe.js').read_text(encoding='utf-8')
    target.write_text(src.replace(anchor, probe + anchor), encoding='utf-8')
    return target.as_uri()


def navigation(page, pan, rev):
    """Same camera, travel, input spacing and restore check as RV4-11B."""
    page.evaluate('qa.at([249, -55, 8])')
    page.wait_for_timeout(500)
    box = page.locator('#nw-map').bounding_box()
    x, y = int(box['x'] + 640), int(box['y'] + 350)
    page.mouse.move(x, y)
    page.wait_for_timeout(250)
    if pan:
        page.mouse.down(button='middle')
    page.evaluate('type => qa.start(type)', 'pointermove' if pan else 'wheel')
    for i in range(1, 49 if pan else 25):
        before = time.monotonic()
        if pan:
            page.mouse.move(x + 10*i, y + 2*i)
        else:
            page.mouse.wheel(0, 20)
        time.sleep(max(0, before + (.016 if pan else .032) - time.monotonic()))
    if pan:
        page.mouse.up(button='middle')
    page.wait_for_function('qa.ready()', timeout=20000)
    sample = page.evaluate('qa.finish()')
    draws, events, final = sample['draws'], sample['events'], sample['pose']
    assert len(events) > 1 and not sample['fault'] and sample['revision'] == rev
    assert sample['restored'] and draws[-1]['pose'] == final
    assert sample['initial'] == [249, -55, 8]
    expected = [189, -43, 8] if pan else [8 * math.exp(-.002 * sum(e['dy'] for e in events))]
    assert all(abs(a-b) < 1e-5 for a,b in zip(final[-len(expected):],expected)), final
    first, last = events[0]['t'], events[-1]['t']
    positions = [d for d in draws if first <= d['end'] <= last and d['moving']]
    assert len({tuple(d['pose']) for d in positions}) > 1
    assert not any(d['moving'] and d['start'] <= t < d['end'] for d in draws for t in sample['native'])
    return dict(events=len(events), finalPose=final, restoreMs=draws[-1]['end']-last,
                movingDrawMs=[d['end']-d['start'] for d in positions])


def reset(page, rev):
    page.mouse.move(8, 8)
    page.evaluate('qa.reset()')
    s = page.evaluate('qa.settle()')
    assert not any(s[k] for k in ['fault', 'selected', 'hover', 'card']) and s['revision'] == rev, s


def point(page, q, rev, switch=False):
    assert page.evaluate('q => qa.permit(q)', q), q
    page.evaluate('qa.arm("pointermove")')
    page.mouse.move(q['x'], q['y'])
    hover = page.evaluate('qa.result()')
    assert hover['hover'] == q['id'] and not hover['fault'] and hover['revision'] == rev, hover
    page.evaluate('qa.arm("pointerdown")')
    page.mouse.down()
    page.mouse.up()
    click = page.evaluate('qa.result()')
    assert click['selected'] == click['card'] == q['id'] and click['visible'], click
    assert bool(click['was']) == switch and not click['fault'] and click['revision'] == rev
    return dict(target=q['id'], kind=q['kind'], switch=switch, hoverMs=hover['done'],
                hoverWorkMs=hover['work'], cardReadyMs=click['ready'], popupMs=click['done'])


def bench(engine, paths, fixtures, rounds):
    errors, tabs, samples = [], {}, {}
    options = {'args':['--disable-gpu', '--disable-dev-shm-usage'],
               'executable_path':os.getenv('CHROMIUM')} if engine.name == 'chromium' else {}
    browser = engine.launch(**options)
    print(engine.name, browser.version, flush=True)
    try:
        ctx = browser.new_context(viewport={'width':1280,'height':800}, device_scale_factor=1, offline=True)
        for build, uri in paths.items():
            page = tabs[build] = ctx.new_page()
            samples[build] = {'motion':[], 'pointer':[]}
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('crash', lambda _: errors.append('crash'))
            page.goto(uri, timeout=90000)
            print(build, 'loaded', flush=True)
            page.wait_for_timeout(500)
            assert page.evaluate("typeof qa === 'object'"), errors
        targets = json.loads((HERE / 'targets.json').read_text())
        for case, (name, pose, count, digest) in CASES.items():
            raw = (fixtures / (name + '.mappo.json')).read_bytes()
            assert hashlib.sha256(raw).hexdigest() == digest
            points = targets[case]
            assert len(points) == 8
            revisions = {}
            for build, page in tabs.items():
                page.bring_to_front()
                s = page.evaluate('text => qa.open(text)', raw.decode())
                assert s['buildings'] == count and not s['fault'] and not errors, (s,errors)
                revisions[build] = s['revision']
                print(build, name, count, 'buildings', flush=True)
                page.wait_for_timeout(650)
            if case == 'old':
                for trial in range(rounds):
                    for build in list(tabs)[::1 if trial % 2 == 0 else -1]:
                        page = tabs[build]
                        page.bring_to_front()
                        reset(page, revisions[build])
                        for action in ('pan','wheel'):
                            result = navigation(page, action == 'pan', revisions[build])
                            samples[build]['motion'].append(dict(action=action, trial=trial, **result))
                        assert not errors, errors
                        print(build, 'pan + wheel', trial+1, flush=True)
            for build, page in tabs.items():
                page.bring_to_front()
                reset(page, revisions[build])
                page.evaluate('v => qa.at(v)', pose)
                page.wait_for_timeout(450)
                point(page, points[-1], revisions[build])  # untimed warmup
                reset(page, revisions[build])
            for i, q in enumerate(points):
                other = None
                for build in list(tabs)[::1 if i % 2 == 0 else -1]:
                    page = tabs[build]
                    page.bring_to_front()
                    rev = revisions[build]
                    reset(page, rev)
                    opening = point(page, q, rev)
                    if other is None:
                        other = next(t for t in points[i+1:] + points[:i] if page.evaluate('q => qa.permit(q)', t))
                    switched = point(page, other, rev, switch=True)
                    for event in [opening, switched]:
                        samples[build]['pointer'].append(dict(case=case, trial=i, **event))
                    reset(page, rev)
                    assert not errors, errors
            print(name, 'hover, open and switch', len(points), 'pairs passed', flush=True)
        return dict(engine=engine.name, version=browser.version, samples=samples)
    finally:
        browser.close()


def summarize(data):
    summary = {}
    for build, samples in data['samples'].items():
        row = summary[build] = {}
        cols = {'hover': [s['hoverMs'] for s in samples['pointer']]}
        for name, switch in [('open', False), ('switch', True)]:
            cols[name] = [s['popupMs'] for s in samples['pointer'] if s['switch'] == switch]
        for name in ['pan', 'wheel']:
            moving = [s for s in samples['motion'] if s['action'] == name]
            cols[name+'Draw'] = [dt for s in moving for dt in s['movingDrawMs']]
            cols[name+'Restore'] = [s['restoreMs'] for s in moving]
        for name, values in cols.items():
            row[name] = dict(n=len(values), medianMs=round(median(values),2),
                             p95Ms=round(sorted(values)[math.ceil(.95*len(values))-1],2))
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--fixtures', type=Path, default=HERE.parent/'fixtures')
    parser.add_argument('--browser', choices=['firefox','chromium','both'], default='both')
    parser.add_argument('--rounds', type=int, default=2)
    args = parser.parse_args()
    if not __debug__ or args.rounds < 1:
        parser.error('Enable Python assertions and select at least one navigation trial')
    builds = dict(archive=args.reference, candidate=args.candidate)
    hashes = {k: hashlib.sha256(p.read_bytes()).hexdigest() for k,p in builds.items()}
    assert hashes['archive'] == ARCHIVE
    results = dict(sha256=hashes, viewport=[1280,800], trials=args.rounds, runs=[])
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        paths = {k: instrument(p, Path(tmp, k+'.html')) for k,p in builds.items()}
        for name in ['firefox','chromium']:
            if args.browser not in [name, 'both']:
                continue
            data = bench(getattr(pw, name), paths, args.fixtures, args.rounds)
            data['summary'] = summarize(data)
            results['runs'].append(data)
            print(name, json.dumps(data['summary']), flush=True)
    args.output.write_text(json.dumps(results, indent=2)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
