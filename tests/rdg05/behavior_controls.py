"""Run negative controls against a completed, fresh browser observation."""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import runpy

HERE = Path(__file__).resolve().parent.parent / 'rco08'


def reject(row, verify, mutate, reason):
    probe = deepcopy(row)
    mutate(probe)
    try:
        verify(probe)
    except (RuntimeError, ValueError) as exc:
        if reason not in str(exc):
            raise
        print('PASS rejected', exc)
    else:
        raise RuntimeError('Accepted invalid browser evidence for ' + reason)


def navigation(row):
    test = runpy.run_path(str(HERE / 'browser.py'))

    def verify(candidate):
        run = test['report'](candidate['studio'], candidate['worlds'], candidate['workers'])
        return test['behavior_report'](run)

    if verify(row) != row['behavior']:
        raise RuntimeError('Stored behavior evidence differs from observations')

    def frame(key):
        return lambda run: run['workers']['live']['frames'][key].update(rgba='0'*64)

    def wrong_browser(run):
        for page in [run['studio'],run['worlds'],*run['workers'].values()]:
            page['browser'] = 'unsupported'

    reject(row, verify, wrong_browser, 'Unexpected browser identity')

    reject(row, verify, lambda r: r['workers']['live']['frames'].pop('restart'),
           'Incomplete camera observations')
    reject(row, verify, frame('wheelBack'), 'View did not return exactly')
    reject(row, verify, frame('newDrag'), 'Fresh and warm editor disagree')
    reject(row, verify, frame('undo'), 'Worker fallback changed')
    reject(row, verify, lambda r: r['workers']['live']['trace'].update(stale=1),
           'Worker error or stale result')
    reject(row, verify, lambda r: r['worlds']['planted'].popitem(),
           'Missing full map round trip')
    def missing_plants(run):
        worlds = run['worlds']
        name = next(iter(worlds['planted']))
        worlds['planted'][name]['png'] = worlds['worlds'][name]['png']

    reject(row, verify, missing_plants, 'Plants missing from view or export')
    reject(row, verify, lambda r: r['studio']['exports']['wayfarers-reopened'].update(bytes=1),
           'View PNG changed on reopen')


def artistic(row):
    test = runpy.run_path(str(HERE / 'browser-artistic.py'))
    verify = test['behavior_report']
    verify(row)

    def broken_textures(run):
        for probe in run['probes']:
            probe['texturesOff'] = probe['full']

    reject(row, verify, lambda r:r.update(browser='unsupported'), 'Unexpected browser identity')
    reject(row, verify, broken_textures, 'Control had no effect')
    reject(row, verify, lambda r: r['probes'][1]['artistic']['stats'].update(different=1),
           'Visible frame failed to return')
    reject(row, verify, lambda r: r['probes'][2]['physical'].update(rgba='0'*64),
           'Unstable physical')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('report', type=Path)
    observation = json.loads(parser.parse_args().report.read_bytes())
    if 'probes' in observation:
        artistic(observation)
    else:
        navigation(observation)
