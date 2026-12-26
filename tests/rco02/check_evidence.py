"""Cross-check the RCO-02 evidence against the current source without running the editor."""
from hashlib import sha256
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]

def read(path):
    return json.loads(path.read_bytes())

def verify(directory):
    record = read(ROOT/'docs/development/checkpoints/royal-consolidation-02-v1.json')
    pilot = record['privatePilot']
    source = read(directory/'receipt.json')
    assert source['sha256'] == pilot['sha256'] and source['bytes'] == pilot['bytes']
    assert source['entry'] == pilot['entry'] and source['units'] == [
        'src/native/preview-app.js',pilot['module'],pilot['entry']]
    for section in ('inputs','tooling'):
        for name,digest in source[section].items():
            assert name.endswith(('.js','.mjs','.json')) and not name.startswith('artifacts/')
            assert sha256((ROOT/name).read_bytes()).hexdigest() == digest, name
    native = source['native']
    assert len(native['order']) == len(set(native['order'])) == native['modules'] == 179
    assert all(name in source['inputs'] for name in native['order'])
    assert len(native['backEdges']) == 35 and native['enginePins'] == 57
    assert source['isolation']['htmlInputs'] == 0 and source['isolation']['readOnly']
    pins = read(ROOT/'src/native/engine/manifest.json')['modules']
    assert len(pins) == 57
    for row in pins:
        assert source['inputs']['src/native/engine/'+row['name']] == row['sha256']
    print('PASS direct graph, 179 native modules, 57 engine pins and both source imports')

    history = read(ROOT/'scripts/development/rrs/history.json')
    frozen = read(directory/'frozen.json')
    assert frozen['revision'] == record['source'] and len(history) == 52
    expected = [(x['stage'],x['sha256']) for x in history] + [('RRS-05',record['playable']['sha256'])]
    assert [(x['stage'],x['sha256']) for x in frozen['stages']] == expected
    assert all(x['identical'] and x['sha256'] == x['secondSha256'] for x in frozen['stages'])
    print('PASS 52 historical stages and RRS-05')

    ref = read(directory/'reference.json')
    assert ref['passed'] and ref['reference'] == record['playable']['sha256']
    assert ref['module'] == source['inputs'][pilot['module']] == pilot['moduleSha256']
    fixture = ROOT/'tests/rrs/fixtures/Ground-Detail-RDA-13B.mappo.json'
    assert ref['fixture'] == sha256(fixture.read_bytes()).hexdigest()
    assert len(set(tuple(row) for row in ref['keys'])) == 214
    assert len(ref['matrix']) == 101 and all(len(row) == 214 for row in ref['matrix'])
    assert ref['automaticDigest'] == sha256(json.dumps(ref['matrix'],separators=(',',':')).encode()).hexdigest()
    assert ref['controlChecks'] == ref['pixelChecks'] == 1134 and 0 < ref['visible'] <= 1134
    assert ref['activityChecks'] == 54 and len(ref['unicode']) == 2
    for sample in ref['samples']:
        index = ref['keys'].index(sample['key'])
        for event in sample['events']:
            value = event['override'] if event['override'] is not None else ref['matrix'][event['map']][index]
            assert value == event['value']
    print('PASS control handlers, 1,134 RGBA pairs and 54 activity brush pairs')

    scripts = set()
    for browser in ['chromium','firefox']:
        result = read(directory/(browser+'.json'))
        assert result['browser'] == browser and result['passed']
        assert result['sha256'] == pilot['sha256'] and result['moduleSha256'] == ref['module']
        assert result['scriptSha256'] == result['expectedScriptSha256']
        scripts.add(result['scriptSha256'])
        assert result['scripts'] == result['editorStarts'] == 1 and result['mounts'] == [1]*4
        assert result['automaticDigest'] == ref['automaticDigest']
        assert result['automaticChecks'] == ref['automaticChecks'] == 21614
        assert result['outputs'] == result['sourceOutputs'] and len(result['outputs']) == 9
        trace = result['trace']
        assert not (result['errors'] or result['externalRequests'] or trace['errors'])
        assert all(trace[k] > 0 for k in ('terrain','regional','previews'))
        assert {w['name'] for w in trace['starts'] if w['blob']} == {'Mappo Placement','Mappo Generation Studio'}
        print('PASS',browser,result['version'],'21,614 automatic values, one offline start, two workers')
    assert len(scripts) == 1
    controls = read(directory/'controls.json')
    assert controls['passed'] and controls['nativeSha256'] == record['nativeSha256']
    assert controls['pilotSha256'] == pilot['sha256'] and controls['restored']
    assert controls['liveEdit'] == [31,32]
    failures = {c['test'] for c in controls['cases'] if c['exit'] != 0}
    assert len(failures) == record['passed']['rejectedFaults'] == 10
    assert failures == {'missing required module','unresolved named import','duplicate local binding',
        'circular pilot import','outside source graph','hidden dynamic import','native scope collision',
        'one-byte drift','stale receipt','stale build after source edit'}
    print('PASS ten rejected faults and live source edit with byte-identical restoration')

if __name__ == '__main__':
    if len(sys.argv) != 2 or not __debug__:
        raise SystemExit('Provide one evidence directory with Python assertions enabled')
    verify(Path(sys.argv[1]))
