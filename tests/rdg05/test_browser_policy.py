"""Offline direct-preview launcher tests. No installed browser is required."""
import os
from pathlib import Path
import subprocess
import unittest
from unittest.mock import Mock, patch

import browser_policy as policy


class SupportedBrowser(unittest.TestCase):
    def setUp(self):
        self.engine = Mock()
        self.engine.name = 'chromium'
        self.browser = self.engine.launch.return_value
        self.browser.browser_type.name = 'chromium'
        self.browser.version = '151.0.7922.34'

    def test_inventory_matches_native_expected_roster(self):
        source = Path(__file__).resolve().parents[2]/'scripts/development/native-browser-policy.mjs'
        script = 'import {SUPPORTED_BROWSERS as b} from "' + source.as_uri() + '";console.log(b.join(","))'
        roster = subprocess.check_output(['node','--input-type=module','-e',script],text=True)
        self.assertEqual(policy.SUPPORTED, ('chromium',))
        self.assertEqual(tuple(roster.strip().split(',')),policy.SUPPORTED)

    def test_only_chromium_can_be_requested(self):
        for value in ('firefox','webkit','both','',None,'Chromium'):
            self.engine.name = value
            with self.subTest(value=value),self.assertRaisesRegex(ValueError,'Unsupported browser'):
                policy.launch(self.engine)
        self.engine.launch.assert_not_called()

    def test_wrong_executable_is_rejected_before_launch(self):
        for value in ('firefox',r'C:\browser\firefox.exe','/tmp/wrong','chrome.exe.bak',''):
            with self.subTest(value=value),patch.dict(os.environ,CHROMIUM=value):
                with self.assertRaisesRegex(ValueError,'Chromium executable'):
                    policy.launch(self.engine)
        self.engine.launch.assert_not_called()

    def test_runtime_and_build_must_match(self):
        with patch.dict(os.environ,clear=True),patch.object(policy,'bundled_version',return_value='151.0.7922.34'):
            self.assertIs(policy.launch(self.engine),self.browser)
            self.assertTrue(self.engine.launch.call_args.kwargs['headless'])
            for name,version in [('firefox','151.0.7922.34'),('chromium',''),('chromium','105.5.201.6')]:
                self.browser.browser_type.name = name
                self.browser.version = version
                with self.subTest(name=name,version=version),self.assertRaises(ValueError):
                    policy.launch(self.engine)
            self.assertEqual(self.browser.close.call_count,3)


if __name__=='__main__':
    unittest.main()
