"""Replay both RCO-06 exceptions from the preserved and replacement evidence."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json
import sys

from perf import APPS, pass_order
from perf_build import compare, PREVIOUS
from compiler_audit import CAMERA, OLD_RECEIPT
import memory


def check_builds(directory):
    receipt = (directory/'receipt.json').read_bytes()
    identity = sha256(receipt).hexdigest()
    data = json.loads((directory/'perf-build.json').read_bytes())
    assert data['rounds'] == 4 and data['node'] == 'v24.24.0'
    assert len(data['sessions']) == (3 if data['sessions'][0]['flags'] else 1)
    flags, receipts = Counter(), {}
    for number, session in enumerate(data['sessions'], 1):
        assert session['number'] == number
        assert [(t['pair'],t['name']) for t in session['trials']] == [
            (i,k) for i in range(5) for k in pass_order(int(number == 2),i)]
        for t in session['trials']:
            assert t['sha256'] == (CAMERA if t['name'] == 'candidate' else PREVIOUS)
            assert receipts.setdefault(t['name'],t['receipt']) == t['receipt']
            assert t['buildMs'] > 0 and any(n >= 2 for _,n,_ in t['samples'])
            assert t['peakPssMiB'] == round(max(row[2] for row in t['samples'])/1024,2)
        assert compare(session) == (session['summary'],session['flags'])
        flags.update((r['metric'],r['stat']) for r in session['flags'])
    assert set(receipts) == set(APPS) and receipts['candidate'] == identity
    assert data['blocked'] == [list(k) for k,n in flags.items() if n >= 2]
    assert data['passed'] == (not data['blocked'])
    return data


def resolve(folder):
    history = folder/'History'
    old = check_builds(history)
    assert old['blocked'] == [['buildMs','p95']]
    saved = (history/'receipt.json').read_bytes()
    assert sha256(saved).hexdigest() == OLD_RECEIPT
    prior, updated = json.loads(saved), json.loads((folder/'receipt.json').read_bytes())
    for k in prior.keys() | updated.keys():
        if k != 'tooling':
            assert prior[k] == updated[k], k
    root = Path(__file__).resolve().parents[2]
    for path,digest in {**updated['inputs'],**updated['tooling']}.items():
        assert sha256((root/path).read_bytes()).hexdigest() == digest, path
    original = json.loads((history/'performance.json').read_bytes())
    assert original['blocked'] == [['firefox','old','peakPssMiB',k] for k in ('median','p95')]
    assert original['candidate'] == updated['sha256'] == CAMERA
    serial = json.loads((folder/'memory.json').read_bytes())
    assert serial['hashes']['candidate']['sha256'] == CAMERA
    assert serial['hashes']['reference']['sha256'] == original['reference'] == memory.perf.REFERENCE
    memory.verify(serial, serial['hashes'], historical=True)
    current = check_builds(folder)
    # Fixed historical ceilings are additional context, separate from the paired decision.
    frozen = {stat:min(s['summary']['reference']['buildMs'][stat+'Ceiling'] for s in old['sessions'])
              for stat in ('median','p95')}
    print('Tightest prior build ceilings, ms', frozen)
    for session in current['sessions']:
        row = session['summary']['candidate']['buildMs']
        print('New median and p95, ms', row['median'], row['p95'],
              'Within all prior ceilings', all(row[k] <= frozen[k] for k in frozen))
    print('Serial Firefox memory', serial['passed'], 'Paired build time and memory', current['passed'])
    if not serial['passed'] or not current['passed']:
        raise SystemExit(2)


if __name__ == '__main__':
    if len(sys.argv) != 2 or not __debug__:
        raise SystemExit('Supply evidence directory and enable assertions')
    resolve(Path(sys.argv[1]))
