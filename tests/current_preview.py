"""Python checks use the same validated live pins as the build verifier."""
from functools import cache
import json
from pathlib import Path
import subprocess

TESTS = Path(__file__).resolve().parent


@cache
def current_preview():
    selector = TESTS.parent / 'scripts/development/current-preview.cjs'
    return json.loads(subprocess.check_output(['node', selector]))


def preview_pin(version=None):
    if version is None:
        return current_preview()['reference']['sha256']
    return json.loads((TESTS / version / 'reference.json').read_bytes())['sha256']
