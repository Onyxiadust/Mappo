"""Exercise the decision rule with in-memory controls. No candidate is delivered."""
import argparse
from copy import deepcopy
import json
from pathlib import Path

from assess import compare
from baseline import REFERENCE, summarize


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline', type=Path)
    args = parser.parse_args()
    if not __debug__:
        parser.error('Enable Python assertions')
    report = json.loads(args.baseline.read_text())
    assert not compare(report, deepcopy(report), REFERENCE)
    print('PASS baseline summaries and equal-control decision')
    modified = deepcopy(report)
    # A synthetic measurement slowdown must be flagged at both statistics.
    changed = []
    for pair in modified['trials']:
        if pair['engine']=='chromium':
            pair['warm']['openMs'] += 100000
            changed.append(pair['warm']['openMs'])
    modified['summary']['chromium']['warm']['openMs'] = summarize(changed, False)
    flags = compare(report, modified, REFERENCE)
    assert len(flags)==2 and {f['statistic'] for f in flags}=={'median','p95'}
    assert all(f['metric']=='openMs' and f['state']=='warm' and f['engine']=='chromium' for f in flags)
    print('PASS deliberate slowdown detected by both median and p95')
    for key in ('missing sample', 'invented memory', 'different browser', 'retired engine'):
        modified = deepcopy(report)
        if key=='missing sample':
            modified['trials'].pop()
        elif key=='invented memory':
            modified['trials'][0]['cold']['peakPssMiB'] += 1
        elif key=='retired engine':
            modified['trials'][0]['engine'] = 'firefox'
        else:
            modified['trials'][0]['version'] = 'different'
        try:
            compare(report, modified, REFERENCE)
        except AssertionError:
            print('PASS rejected '+key)
        else:
            raise AssertionError('Invalid control accepted for '+key)
