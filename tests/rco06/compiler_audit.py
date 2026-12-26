"""Count parser work in separate diagnostic processes and check full compiler output."""
import argparse
import json
import subprocess
from hashlib import sha256
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPILER = 'scripts/development/consolidation/compile.mjs'
CAMERA = 'ccf07591c100f46e8dcfeed17e1611a11681b2056f338e3511611ed41da9deaa'
OLD_RECEIPT = '19576dc8073174865a4b49c980eb2b27db09a153a6e45ec5e80781d436bee6c3'


def diagnostic(root):
    run = subprocess.run(['node', '--expose-internals', '--require', str(HERE/'parse-audit.cjs'),
                          COMPILER, '--camera'], cwd=root, capture_output=True, timeout=180)
    if run.returncode:
        raise RuntimeError(run.stderr.decode())
    product, counts = json.loads(run.stdout), json.loads(run.stderr)
    assert sha256(product['html'].encode()).hexdigest() == CAMERA == product['receipt']['sha256']
    return product, counts


def audit(old, new, evidence):
    original = (evidence/'History/receipt.json').read_bytes()
    assert sha256(original).hexdigest() == OLD_RECEIPT
    old_receipt = json.loads(original)
    new_receipt = json.loads((evidence/'receipt.json').read_bytes())
    before, a = diagnostic(old)
    after, b = diagnostic(new)
    for root, compiled, record in ((old, before, old_receipt), (new, after, new_receipt)):
        for path, digest in {**record['tooling'], **record['inputs']}.items():
            assert sha256((root/path).read_bytes()).hexdigest() == digest, path
        assert compiled['receipt'] == {k:v for k,v in record.items() if k not in ('tooling','isolation')}
    assert old_receipt['isolation'] == new_receipt['isolation']
    changes = sorted(k for k,v in old_receipt['tooling'].items() if new_receipt['tooling'][k] != v)
    assert changes == [str(Path(COMPILER).with_name(k)) for k in ('compile.mjs','link.mjs','slots.mjs')]
    assert before == after
    assert 0 < b['parses'] < a['parses'] and 0 < b['parsedBytes'] < a['parsedBytes']
    controls = json.loads((evidence/'controls.json').read_bytes())
    assert controls['candidate'] == CAMERA and controls['passed'] and controls['restored']
    assert len(controls['cases']) == 13
    return dict(passed=True, old=a, new=b, files=new_receipt['native']['modules'],
                sameHtml=True, sameInputs=True, sameGraph=True, controls=len(controls['cases']),
                toolingChanged=changes, candidate=CAMERA)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('previous', type=Path)
    parser.add_argument('evidence', type=Path)
    args = parser.parse_args()
    if not __debug__:
        parser.error('Enable Python assertions')
    result = audit(args.previous, HERE.parents[1], args.evidence)
    print(json.dumps(result, indent=2))
