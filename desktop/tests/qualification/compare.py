"""Apply existing responsiveness rules to two paired Electron launches per version."""
import json
from functools import cache
from pathlib import Path
import subprocess
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'tests/rdg03'))
from assess import assess, require


@cache
def current_editor():
    """Load the trusted checkout's selector and desktop pins, independent of the ZIP."""
    source = Path(__file__).resolve().parents[3]
    return json.loads(subprocess.check_output([
        'node', '-p', "JSON.stringify(require('./desktop/packaging/identity.cjs').identity)"
    ], cwd=source))


def check_editor(editor, old):
    if old:
        path = Path(__file__).resolve().parents[3] / 'tests/rst09/reference.json'
        reference = json.loads(path.read_bytes())
        require(reference['milestone'] == 'RST-09' and
                all(editor.get(key) == reference[key] for key in ('milestone', 'sha256', 'bytes')),
                'Wrong historical editor')
    else:
        require(editor == current_editor(), 'Wrong candidate editor')


def compare(root, mode, hz, host):
    keys = ['labelThroughFrame', 'selectionThroughFrame'] if mode == 'warm' else [
        'save', 'open', 'labelThroughFrame', 'pan', 'zoom']
    def read(name, key):
        raw = json.loads((root/name/(mode+'.json')).read_bytes())
        require(raw['complete'] and not raw.get('failed') and raw['mode'] == mode, 'Incomplete run')
        old = name.startswith('prior') or name.startswith('oldwarm')
        check_editor(raw['editor'], old)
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
    if any(r['action'] in ('block','significant','priority','motion','investigate','check-impact','insufficient')
           for group in results.values() for r in group.values()):
        sys.exit(3)
