"""Validate the narrow local decision on the recorded RCO-08 preview."""
from pathlib import Path
import argparse

import evidence

APPROVAL_SHA = "3e17f86f4287e9d7fee0213da50c0b3aed7e5e59ab382cf0a15883199d85e3e5"

def validate(folder):
    import json
    if not __debug__:
        raise RuntimeError('Enable assertions')
    approved=evidence.load(evidence.ROOT/'docs/development/checkpoints/royal-consolidation-08-v1.json')['localAcceptance']
    assert evidence.digest(json.dumps(approved,sort_keys=True).encode())==APPROVAL_SHA
    assert approved['candidate']==evidence.H
    for name,expected in approved['evidence'].items():
        assert evidence.digest((folder/name).read_bytes())==expected,name
    assert (folder/'qualification.arms').is_dir()
    timing=evidence.replay(folder)
    assert timing['passed'] is False
    decision=evidence.load(folder/'decision.json')
    assert not decision['switched'] and not decision['buildBlocks']
    assert timing['blocked']==approved['exceptions']==decision['browserBlocks']
    assert decision['candidate']==approved['candidate']==timing['hashes']['candidate']['sha256']
    print('PASS local RCO-08 acceptance with exactly three owner-approved p95 exceptions.')
    print('Strict timing result remains blocked.',timing['blocked'])

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    validate(parser.parse_args().folder.resolve())
