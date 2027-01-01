"""Compare offline history and landscape reports from one browser and version."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re

HISTORY = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
ITEM = ('itemOff', 'itemFull', 'itemAuto')
FRAMES = ('initial', 'zeroCoverage', 'fullCoverage', 'texturesOff', 'texturesOn', 'zeroDetail',
          'fullDetail', 'hybrid', 'physical', 'artistic', 'edited', 'reopened') + ITEM
STUDIO = ('studioBefore', 'studioAfter')
EXPORTS = ('wayfarers-city', 'wayfarers-view', 'wayfarers-reopened')
SAVES = ('before', 'edited', 'reset', 'reopened', 'studioReset') + ITEM
SNAPSHOTS = ('before', 'edited', 'afterExports', 'reopened', 'beforeStudio', 'previewOnly')
GENERATED = ('generated', 'studioReopened')


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def digest(value):
    return re.fullmatch('[0-9a-f]{64}', value)


def validate(run):
    trace = run['trace']
    require(run['passed'] and not run['errors'] and not trace['errors']
            and not run['externalRequests'], 'Offline run failed')
    require(run['editorStarts'] == run['scripts'] == 1 and run['mounts'] == [1]*4, 'Startup')
    require(trace['terrain'] > 0 and trace['regional'] > 0
            and dict(name='Mappo Generation Studio', blob=True) in trace['starts'], 'Studio worker')
    require(digest(run['scriptSha256']), 'Missing script hash')
    frames, saves, snapshots, exports = (run[k] for k in ('frames', 'saves', 'snapshots', 'exports'))
    require(set(frames) == set(FRAMES + STUDIO) and set(exports) == set(EXPORTS), 'Frame coverage')
    require(set(saves) == set(SAVES + GENERATED) and set(snapshots) == set(SNAPSHOTS + GENERATED),
            'Document coverage')
    require(all(digest(value) for value in saves.values()), 'Missing document digest')
    require(len({saves[key] for key in ITEM}) == len(ITEM), 'Item overrides')
    for name, frame in frames.items():
        require(frame['width'] > 0 and frame['height'] > 0 and digest(frame['rgba']), name)
    for name, export in exports.items():
        frame = export['frame']
        require(digest(export['sha256']) and digest(frame['rgba']) and export['bytes'] > 0
                and (frame['width'], frame['height']) == (896, 640), name)
    require(exports['wayfarers-view'] == exports['wayfarers-reopened'], 'View PNG changed on reopen')
    for name, row in snapshots.items():
        require(digest(row['accepted']) and digest(row['archive']) and row['revision'] > 0, name)
        if name in saves:
            require(saves[name] == row['archive'], name + ' archive')
    require(frames['studioBefore'] != frames['studioAfter'], 'No Studio repaint')
    require(snapshots['beforeStudio'] == snapshots['previewOnly'], 'Preview changed accepted state')
    require(saves['generated'] == saves['studioReopened']
            and snapshots['generated']['accepted'] == snapshots['studioReopened']['accepted'],
            'Studio reopen changed accepted world')
    require(run['studio']['settings'] == dict(groundCoverage=63, groundDetail=42, decorationDensity=81),
            'Studio settings')
    require(digest(run['studio']['seeded']), 'Missing seeded document digest')


def compare(reference, direct, expected):
    require(digest(expected) and expected != HISTORY, 'Expected a distinct candidate')
    require(reference['sha256'] == HISTORY and direct['sha256'] == expected, 'Unexpected editor input')
    require(reference['scriptSha256'] != direct['scriptSha256'], 'Compared the same script twice')
    for run in (reference, direct):
        validate(run)
    for field in ('browser', 'version', 'fixture', 'groundFixture', 'preset'):
        require(reference[field] == direct[field], 'Different ' + field)
    # Wildmere receives new world and entity IDs, which also affect its
    # preview. Each run checks that the preview changes without editing
    # Wayfarers, then preserves the exact new IDs through save and reopen.
    require(reference['studio']['world'] != direct['studio']['world'], 'Reused Studio world')
    changed = []
    for group, keys in [('frames', FRAMES), ('exports', EXPORTS), ('saves', SAVES),
                        ('snapshots', SNAPSHOTS), ('studio', ('settings', 'kinds', 'seeded'))]:
        for key in keys:
            if reference[group][key] != direct[group][key]:
                changed.append(group + '.' + key)
    require(not changed, 'Changed ' + ', '.join(changed))
    return dict(passed=True, browser=direct['browser'], version=direct['version'], reference=HISTORY,
                candidate=expected, frames=list(FRAMES), exports=list(EXPORTS), saves=list(SAVES),
                snapshots=list(SNAPSHOTS), settings=direct['studio']['settings'], kinds=direct['studio']['kinds'],
                seeded=direct['studio']['seeded'])


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('history', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('candidate_sha256')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    history = args.history.read_bytes()
    candidate = args.candidate.read_bytes()
    try:
        report = compare(json.loads(history), json.loads(candidate), args.candidate_sha256)
    except (KeyError, TypeError, ValueError) as error:
        report = dict(passed=False, error=str(error))
    report['historyReport'] = sha256(history).hexdigest()
    report['candidateReport'] = sha256(candidate).hexdigest()
    with args.output.open('x', encoding='utf8') as stream:
        json.dump(report, stream, indent=2)
        stream.write('\n')
    if not report['passed']:
        raise SystemExit(report['error'])
    print('PASS', report['browser'], len(report['frames']), 'frames,', len(report['exports']),
          'PNGs, saves, accepted snapshots and Studio handoff')
