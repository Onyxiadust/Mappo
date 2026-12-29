"""Apply existing responsiveness rules to two paired Electron launches per version."""
import json
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'tests/rdg03'))
from assess import assess, require


def compare(root, mode, hz, host):
    keys = ['labelThroughFrame', 'selectionThroughFrame'] if mode == 'warm' else [
        'save', 'open', 'labelThroughFrame', 'pan', 'zoom']
    def read(name, key):
        raw = json.loads((root/name/(mode+'.json')).read_bytes())
        require(raw['complete'] and not raw.get('failed') and raw['mode'] == mode, 'Incomplete run')
        old = name.startswith('prior') or name.startswith('oldwarm')
        require(raw['editor']['milestone'] == ('RST-09' if old else 'RST-14C'), 'Build order')
        motion = key in ('pan', 'zoom')
        # Use the first 90 consecutive active intervals, not the fastest 90.
        values = raw['samples'][key][:90] if motion else raw['samples'][key]
        require(len(values) == (90 if motion else 40), 'Missing observations')
        width, height, scale = raw['viewport']
        return dict(format='rdg-03-v1', runId=raw['id'], sha256=raw['editor']['sha256'],
                    samplesMs=values, failures=[], conditions=dict(browser='chromium',
                    version='Electron '+raw['electron'], host=host+' '+raw['platform'],
                    viewport=[width,height], dpr=scale, fixture='High Pass',
                    scenario=mode+' '+key, cache='warm', hz=hz, kind='motion' if motion else 'latency'))
    before, after = ('oldwarm','nowwarm') if mode == 'warm' else ('prior','bench')
    return {k:assess([(read(before+i,k),read(after+i,k)) for i in '12']) for k in keys}


if __name__ == '__main__':
    root, rate, host = sys.argv[1:]
    results = {mode:compare(Path(root), mode, float(rate), host) for mode in ['bench','warm']}
    print(json.dumps(results,indent=2))
    if any(r['action'] in ('block','significant','priority','motion','investigate','insufficient')
           for group in results.values() for r in group.values()):
        sys.exit(3)
