"""Keep both startup cases mandatory even on the fast planning route."""
from copy import deepcopy
from hashlib import sha256
import unittest

from evidence import script_digest, validate


EDITOR = b'<script>fixture()</script>'
PIN = sha256(EDITOR).hexdigest()


def observation(source):
    return dict(browser='chromium', version='151.0.7922.34', sha256=PIN, scriptSha256=script_digest(EDITOR),
                scripts=1, editorStarts=1, mounts=[1] * 4, passed=True, errors=[], externalRequests=[],
                overview=True, tourControl=True,
                startup=dict(covered=4, legacy=0, earlyMap=0, loader=5, denied=source == 'idle',
                             first=dict(ms=9, source=source, primed='true', city='High Pass', base='8192x6345')))


class StartupEvidence(unittest.TestCase):
    def setUp(self):
        self.worker, self.idle = map(observation, ('worker', 'idle'))
        self.pair = [self.worker, self.idle]
        self.assertEqual(validate(self.pair, EDITOR, PIN), self.worker['version'])

    def test_both_distinct_cases_required(self):
        for rows in ([], [self.worker], [self.idle], [self.worker] * 2, [self.idle] * 2,
                     self.pair[::-1], self.pair + [self.worker]):
            with self.assertRaises(ValueError):
                validate(rows, EDITOR, PIN)

    def test_neither_result_can_hide_missing_behavior(self):
        for index in range(2):
            for key, value in [
                ('browser', 'firefox'), ('browser', 'webkit'), ('version', '0'), ('version', '150.1.2.3'),
                ('sha256', 'b' * 64), ('scriptSha256', 'c' * 64), ('scripts', 2), ('passed', False),
                ('editorStarts', 2), ('mounts', [1, 1, 0, 1]), ('errors', ['boom']),
                ('externalRequests', ['external']), ('overview', False), ('tourControl', False),
                ('startup.legacy', 1), ('startup.earlyMap', 1), ('startup.loader', 9),
                ('startup.covered', 0), ('startup.denied', not bool(index)),
                ('startup.first.source', 'none'), ('startup.first.primed', 'false'),
                ('startup.first.city', 'Other'), ('startup.first.base', '8192x6346')
            ]:
                with self.subTest(index=index, key=key, value=value):
                    rows = deepcopy(self.pair)
                    part = rows[index]
                    *path, leaf = key.split('.')
                    for step in path:
                        part = part[step]
                    part[leaf] = value
                    with self.assertRaises(ValueError):
                        validate(rows, EDITOR, PIN)


if __name__ == '__main__':
    unittest.main()
