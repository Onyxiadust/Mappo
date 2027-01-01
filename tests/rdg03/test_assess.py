"""Synthetic decision controls. No editor timings are asserted here."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from uuid import uuid4

from assess import assess


def pair(delta=0, n=10, hz=None):
    conditions = dict(browser='chromium', version='test', fixture='map', viewport=[1536, 838],
                      dpr=1, scenario='open', cache='warm', host='test', kind='latency')
    if hz:
        conditions.update(scenario='pan', kind='motion', hz=hz)
    start = 1000 / hz if hz else 20
    return [dict(format='rdg-03-v1', runId=uuid4().hex, sha256=key * 64, conditions=conditions.copy(),
                 samplesMs=[value] * n, failures=[]) for key, value in [('a', start), ('b', start+delta)]]


class DecisionTests(unittest.TestCase):
    def test_action_boundaries_and_improvement(self):
        for delta, expected in [(-10,'record'), (3,'record'), (4.999,'record'), (5,'monitor'),
                                (19.99,'monitor'), (20,'investigate'), (49.99,'investigate'),
                                (50,'priority'), (100,'priority'), (100.01,'significant')]:
            with self.subTest(delta=delta):
                result = assess([pair(delta), pair(delta)], 'Visible pause')
                self.assertEqual(result['action'], expected)

    def test_decimal_cutoffs(self):
        for before, after, expected in [(3.2, 8.2, 'monitor'), (12.3, 32.3, 'investigate'),
                                        (14.1, 64.1, 'priority'), (28.3, 128.3, 'priority')]:
            pairs = [pair(), pair()]
            for base, candidate in pairs:
                base['samplesMs'] = [before]*10
                candidate['samplesMs'] = [after]*10
            self.assertEqual(assess(pairs, 'Visible pause')['action'], expected)

    def test_moderate_change_needs_observed_effect(self):
        self.assertEqual(assess([pair(22), pair(22)])['action'], 'check-impact')
        self.assertEqual(assess([pair(22)], 'A pause')['action'], 'unconfirmed')

    def test_small_samples_never_make_tail_decisions(self):
        for n in (4, 8, 9, 10, 39):
            p = pair(n=n)
            p[1]['samplesMs'][-1] = 800
            result = assess([p])
            self.assertEqual(result['action'], 'insufficient' if n < 10 else 'record')
            candidate = result['sessions'][0]['candidate']
            self.assertEqual(candidate['maximum'], 800)
            self.assertNotIn('p95', candidate)

    def test_repeatable_slow_tail(self):
        pairs = [pair(n=40), pair(n=40)]
        for _, run in pairs:
            run['samplesMs'][-3:] = [140, 160, 500]
        result = assess(pairs)
        self.assertEqual(result['confirmed'], {'p95':'significant'})
        self.assertEqual(result['sessions'][0]['candidate']['p95'], 140)

    def test_one_outlier_or_different_statistics_cannot_confirm(self):
        self.assertEqual(assess([pair(110), pair(3)])['action'], 'unconfirmed')
        tail = pair(n=40)
        tail[1]['samplesMs'][-4:] = [240]*4
        middle = pair(110, n=40)
        middle[0]['samplesMs'][-4:] = [130]*4
        self.assertEqual(assess([tail, middle])['confirmed'], {})
        self.assertEqual(assess([pair(51), pair(4), pair(110)])['action'], 'priority')

    def test_motion_uses_display_period(self):
        for hz, expected in [(60,'record'), (120,'motion')]:
            self.assertEqual(assess([pair(3,60,hz), pair(3,60,hz)])['action'], expected)
        self.assertEqual(assess([pair(20,59,60)])['action'], 'insufficient')

    def test_stutter_can_hide_below_p95(self):
        pairs = [pair(0,60,60), pair(0,60,60)]
        for _, run in pairs:
            run['samplesMs'][:3] = [35]*3
        self.assertEqual(assess(pairs)['confirmed'], {'latePercent':'motion'})

    def test_block_even_without_samples(self):
        for reason in ['freeze', 'crash', 'lost input']:
            p = pair()
            p[1].update(failures=[reason], samplesMs=[])
            self.assertEqual(assess([p])['action'], 'block')

    def test_retired_or_absent_browser_never_qualifies(self):
        for browser in ('firefox', 'webkit', '', None):
            with self.subTest(browser=browser), self.assertRaisesRegex(ValueError, 'Unsupported browser'):
                p = pair()
                for row in p:
                    row['conditions']['browser'] = browser
                assess([p])

    def test_unmatched_conditions_are_rejected(self):
        for k, v in dict(browser='unsupported', version='different', host='elsewhere', scenario='zoom',
                         fixture='other', cache='cold', viewport=[800,600], dpr=2, hz=120).items():
            with self.subTest(k=k), self.assertRaises(ValueError):
                p = pair(hz=60)
                p[1]['conditions'][k] = v
                assess([p])

    def test_invalid_or_replayed_reports(self):
        for value in (-1, True, float('nan'), float('inf'), None):
            p = pair()
            p[0]['samplesMs'][0] = value
            with self.assertRaises(ValueError):
                assess([p])
        p = pair()
        for pairs in ([], [p,p], [p,pair()[::-1]], [[p[0], pair(n=9)[1]]]):
            with self.assertRaises(ValueError):
                assess(pairs)
        p[1]['sha256'] = p[0]['sha256']
        self.assertEqual(assess([p])['action'], 'same-build-control')

    def test_cli_exit_status(self):
        blocked = pair()
        blocked[1]['failures'] = ['crash']
        with tempfile.TemporaryDirectory() as tmp:
            for expected, runs in [(0,pair(3)), (1,pair()[:1]), (2,blocked), (3,pair(101)+pair(101))]:
                files = []
                for i, run in enumerate(runs):
                    path = Path(tmp) / str(i)
                    path.write_text(json.dumps(run))
                    files.append(path)
                cmd = [sys.executable, '-B', Path(__file__).with_name('assess.py'), *files]
                proc = subprocess.run(cmd, capture_output=True)
                self.assertEqual(proc.returncode, expected, proc.stderr)


if __name__ == '__main__':
    unittest.main()
