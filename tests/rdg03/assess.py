"""Compare matched editor timing runs. This never launches browsers or retries."""
import argparse
import json
import math
import re
import statistics
import sys
from pathlib import Path


MEDIAN_MIN = 10
P95_MIN = 40
MOTION_MIN = 60
LATENCY = ('record', 'monitor', 'investigate', 'priority', 'significant')


def latency_band(delta):
    # A slowdown of exactly 100 ms is still in the priority band.
    return sum((delta >= 5, delta >= 20, delta >= 50, delta > 100))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def number(x):
    return type(x) in (int, float) and math.isfinite(x)


def validate(run):
    require(isinstance(run, dict) and run.get('format') == 'rdg-03-v1', 'Unknown report format')
    require(isinstance(run.get('runId'), str) and run['runId'].strip(), 'Missing run ID')
    require(isinstance(run.get('sha256'), str) and re.fullmatch('[0-9a-f]{64}', run['sha256']),
            'Invalid build SHA-256')
    c = run.get('conditions')
    require(isinstance(c, dict), 'Missing conditions')
    for field in ('version', 'fixture', 'host', 'scenario'):
        require(isinstance(c.get(field), str) and c[field].strip(), 'Missing ' + field)
    require(c.get('browser') in ('firefox', 'chromium'), 'Unsupported browser')
    require(c.get('cache') in ('warm', 'cold'), 'Separate cold and warm observations')
    require(c.get('kind') in ('latency', 'motion'), 'Unknown metric kind')
    view = c.get('viewport')
    require(isinstance(view, list) and len(view) == 2 and
            all(type(n) is int and n > 0 for n in view), 'Invalid viewport')
    require(number(c.get('dpr')) and c['dpr'] > 0, 'Invalid pixel ratio')
    if c['kind'] == 'motion':
        require(number(c.get('hz')) and c['hz'] > 0 and math.isfinite(1000 / c['hz']),
                'Motion needs a target refresh rate')
    failures = run.get('failures')
    require(isinstance(failures, list) and all(isinstance(f, str) and f.strip() for f in failures),
            'Supply a list of functional failures, empty if none')
    values = run.get('samplesMs')
    require(isinstance(values, list) and (values or failures), 'No observations')
    require(all(number(v) and v >= 0 and (v > 0 or c['kind'] == 'latency') for v in values),
            'Invalid duration')


def summarize(values, budget):
    n = len(values)
    result = dict(n=n, maximum=max(values))
    if n >= (MOTION_MIN if budget else MEDIAN_MIN):
        result['median'] = statistics.median(values)
    if n >= (MOTION_MIN if budget else P95_MIN):
        result['p95'] = sorted(values)[math.ceil(.95 * n) - 1]
    if budget and n >= MOTION_MIN:
        result['latePercent'] = 100 * sum(t > 1.5 * budget for t in values) / n
    return result


def assess(pairs, impact=None):
    """Each pair comes from fresh baseline and candidate browser launches."""
    require(pairs, 'Provide at least one pair')
    seen, failures = set(), []
    for pair in pairs:
        require(len(pair) == 2, 'A pair needs both reports')
        for run in pair:
            validate(run)
            require(run['runId'] not in seen, 'Repeated run ID')
            seen.add(run['runId'])
            if run['failures']:
                failures.append(dict(runId=run['runId'], failures=run['failures']))
    if failures:
        return dict(action='block', failures=failures)

    conditions = pairs[0][0]['conditions']
    hashes = [r['sha256'] for r in pairs[0]]
    budget = 1000 / conditions['hz'] if conditions['kind'] == 'motion' else None
    sessions = []
    for pair in pairs:
        require(all(r['conditions'] == conditions for r in pair), 'Unmatched measurement conditions')
        require([r['sha256'] for r in pair] == hashes, 'Builds changed or swapped across pairs')
        before, after = [summarize(r['samplesMs'], budget) for r in pair]
        require(before['n'] == after['n'], 'Unmatched sample counts')
        signals = {}
        for stat in ('median', 'p95', 'latePercent'):
            if stat not in before or stat not in after:
                continue
            # Decimal browser timings can straddle exact thresholds in binary.
            delta = round(after[stat] - before[stat], 9)
            if not budget:
                level = LATENCY[latency_band(delta)]
            else:
                # Percentage points for late frames, milliseconds for intervals.
                slow = (delta >= 5 if stat == 'latePercent' else
                        round(after[stat] - budget, 9) > 0 and delta >= round(budget / 4, 9))
                level = 'motion' if slow else 'record'
            signals[stat] = dict(delta=delta, level=level)
        sessions.append(dict(runIds=[r['runId'] for r in pair], baseline=before,
                             candidate=after, signals=signals))

    # Require at least two independent observations and a majority for the
    # same statistic. A bad median cannot confirm an unrelated bad tail.
    needed = max(2, len(sessions) // 2 + 1)
    confirmed = {}
    levels = ('record', 'motion') if budget else LATENCY
    for stat in ('median', 'p95', 'latePercent'):
        ranks = sorted((levels.index(s['signals'][stat]['level']) for s in sessions
                        if stat in s['signals']), reverse=True)
        if len(ranks) >= needed and ranks[needed - 1] > 0:
            confirmed[stat] = levels[ranks[needed - 1]]

    strongest = max(confirmed.values(), key=levels.index, default='record')
    observed = {v['level'] for s in sessions for v in s['signals'].values()}
    if hashes[0] == hashes[1]:
        action = 'same-build-control'
    elif strongest == 'investigate' and not (impact or '').strip():
        action = 'check-impact'
    elif strongest in ('priority', 'significant', 'motion', 'investigate'):
        action = strongest
    elif observed.intersection(('priority', 'significant', 'motion', 'investigate')):
        action = 'unconfirmed'
    elif 'monitor' in observed:
        action = 'monitor'
    elif not observed:
        action = 'insufficient'
    else:
        action = 'record'
    return dict(action=action, conditions=conditions, baselineSha256=hashes[0],
                candidateSha256=hashes[1], frameBudgetMs=budget, impact=impact,
                pairsRequired=needed, confirmed=confirmed, sessions=sessions)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('files', type=Path, nargs='+', help='BASELINE CANDIDATE [BASELINE CANDIDATE ...]')
    parser.add_argument('--impact', help='Observed user-visible effect for a repeated 20–<50 ms delay')
    args = parser.parse_args()
    try:
        require(len(args.files) % 2 == 0, 'Pass reports in baseline/candidate pairs')
        runs = [json.loads(p.read_bytes()) for p in args.files]
        result = assess(list(zip(runs[::2], runs[1::2])), args.impact)
        print(json.dumps(result, indent=2, allow_nan=False))
    except (OSError, ValueError, OverflowError) as error:
        print('Invalid evidence:', error, file=sys.stderr)
        return 1
    if result['action'] == 'block':
        return 2
    if result['action'] in ('motion', 'investigate', 'priority', 'significant'):
        return 3
    return 0


if __name__ == '__main__':
    sys.exit(main())
