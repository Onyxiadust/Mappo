"""Compare two independent RCO-04 browser runs in the same engine and version."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re

HISTORY = '8c31d6f09366200c47fb395a951cbae4b79e11e69c7ee805dc0d149728d47bb0'
CHECKS = (
    'empty', 'added', 'moved', 'rotated', 'drawn', 'deleted', 'undoDelete',
    'redoDelete', 'undoAgain', 'cleared', 'manualReload', 'auto', 'erased',
    'restored', 'reErased', 'cartMoved', 'autoReload',
)
DOMAINS = {'project', 'canvas', 'palette', 'scatter', 'workspace'}


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def compare(reference, direct, expected):
    require(re.fullmatch('[0-9a-f]{64}', expected) and expected != HISTORY, 'Expected a distinct candidate')
    require(reference['sha256'] == HISTORY and direct['sha256'] == expected, 'Unexpected editor input')
    require(reference['scriptSha256'] != direct['scriptSha256'], 'Compared the same script twice')
    for run in (reference, direct):
        require(run['passed'] and not run['errors'] and not run['trace']['errors']
                and not run['externalRequests'], 'Offline run failed')
        require(run['editorStarts'] == run['scripts'] == 1 and run['mounts'] == [1]*4, 'Startup')
        require(set(run['states']) == set(run['pixels']) == set(CHECKS), 'Incomplete capture sequence')
    for field in ('browser', 'version', 'fixtures', 'manual', 'generated'):
        require(reference[field] == direct[field], 'Different ' + field)
    menu = reference['menu']
    require(list(menu) == list(direct['menu']) == ['Plants', 'Fences', 'Everyday'], 'Add categories')
    kinds = set()
    for category, tiles in menu.items():
        actual = direct['menu'][category]
        require(len(actual) == len(tiles), 'Tile count changed for ' + category)
        for tile, current in zip(tiles, actual):
            require(tile == current, 'Changed menu entry or thumbnail for ' + tile['kind'])
            require(re.fullmatch('[0-9a-f]{64}', tile['rgba']), 'Missing thumbnail digest')
            kinds.add(tile['kind'])
    require(len(kinds) == sum(map(len, menu.values())) == 159, 'Catalog coverage')
    for key in CHECKS:
        old, new = reference['states'][key], direct['states'][key]
        require(set(old) == set(new) == DOMAINS, 'Incomplete save at ' + key)
        for domain in DOMAINS:
            require(re.fullmatch('[0-9a-f]{64}', old[domain]) and old[domain] == new[domain],
                    f'Different saved {domain} at {key}')
        pixels = reference['pixels'][key]
        require(re.fullmatch('[0-9a-f]{64}', pixels) and pixels == direct['pixels'][key],
                'Different full canvas at ' + key)
    return dict(passed=True, browser=direct['browser'], version=direct['version'], reference=HISTORY,
                candidate=expected, thumbnails=len(kinds), savedStates=len(CHECKS), frames=len(CHECKS),
                domains=sorted(DOMAINS), checks=list(CHECKS))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('history', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('candidate_sha256')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    history = args.history.read_bytes()
    direct = args.candidate.read_bytes()
    report = compare(json.loads(history), json.loads(direct), args.candidate_sha256)
    report['historyReport'] = sha256(history).hexdigest()
    report['candidateReport'] = sha256(direct).hexdigest()
    with args.output.open('x', encoding='utf8') as stream:
        json.dump(report, stream, indent=2)
        stream.write('\n')
    print('PASS', report['browser'], report['thumbnails'], 'thumbnails,', report['frames'],
          'full RGBA frames and', report['savedStates'], 'matching saved states')
