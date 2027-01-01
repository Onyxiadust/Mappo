"""Validate both independent High Pass startup routes before accepting a job."""
import argparse
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
import re


def require(ok, message):
    if not ok:
        raise ValueError(message)


def script_digest(data):
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>', data.decode(), re.I | re.S)
    require(len(scripts) == 1, 'Expected one inline editor script')
    return sha256(scripts[0].replace('\r\n', '\n').replace('\r', '\n').encode()).hexdigest()


def validate(rows, editor, digest):
    require(len(rows) == 2, 'Need both worker and denied-worker observations')
    require(sha256(editor).hexdigest() == digest, 'Wrong editor digest')
    script = script_digest(editor)
    version = None
    for row, source in zip(rows, ('worker', 'idle'), strict=True):
        require(row['browser'] == 'chromium', 'Wrong browser')
        require(re.fullmatch(r'\d+\.\d+\.\d+\.\d+', row['version']) and
                version in (None, row['version']), 'Missing or inconsistent Chromium version')
        version = row['version']
        require(row['sha256'] == digest and row['scriptSha256'] == script, 'Wrong preview or script')
        require(row['passed'] is True and row['scripts'] == 1 and row['editorStarts'] == 1
                and row['mounts'] == [1] * 4, 'Incomplete editor mount')
        require(row['errors'] == [] and row['externalRequests'] == [], 'Errors or external requests')
        require(row['overview'] is True and row['tourControl'] is True, 'Incomplete tour or overview')
        startup = row['startup']
        first = startup['first']
        require(first['source'] == source and startup.get('denied', False) is (source == 'idle'),
                'Missing or duplicated startup route')
        require(first['base'] == '8192x6345' and first['primed'] == 'true'
                and first['city'] == 'High Pass', 'Unprimed or incorrect map')
        require(startup['covered'] > 0 and startup['legacy'] == startup['earlyMap'] == 0
                and isfinite(first['ms']) and 0 <= startup['loader'] < first['ms'],
                'Uncovered first frame or early map')
    return version


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('sha256')
    parser.add_argument('reports', nargs=2, type=Path)
    args = parser.parse_args()
    require(not args.reports[0].samefile(args.reports[1]), 'Reused startup report')
    rows = [json.loads(path.read_bytes()) for path in args.reports]
    version = validate(rows, args.html.read_bytes(), args.sha256)
    # Preserve both checked observations in the job log after scratch cleanup.
    print('PASS independent Chromium startup paths', version, args.sha256)
    for path, row in zip(args.reports, rows, strict=True):
        print(path.name, json.dumps(row, sort_keys=True, separators=(',', ':')))


if __name__ == '__main__':
    main()
