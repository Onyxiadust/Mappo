"""Launch only the supported direct-preview browser, including in maintained replay tools."""
from importlib.resources import files
import json
import os
import re

SUPPORTED = ('chromium',)
EXECUTABLE = re.compile(
    r'(?:chromium(?:-browser)?|chrome|google[- ]chrome(?:-stable| for testing)?|chrome-headless-shell|headless_shell)(?:\.exe)?',
    re.IGNORECASE | re.ASCII)


def bundled_version():
    manifest = json.loads(files('playwright').joinpath('driver/package/browsers.json').read_bytes())
    shell, = (item for item in manifest['browsers'] if item['name'] == 'chromium-headless-shell')
    return shell['browserVersion']


def launch(engine):
    if engine.name not in SUPPORTED:
        raise ValueError('Unsupported browser')
    path = os.getenv('CHROMIUM')
    if path is not None and not EXECUTABLE.fullmatch(re.split(r'[\\/]', path)[-1]):
        raise ValueError('Expected a Chromium executable')
    browser = engine.launch(executable_path=path, headless=True,
                            args=['--disable-gpu', '--disable-dev-shm-usage'])
    try:
        if browser.browser_type.name != engine.name or not re.fullmatch(r'\d+(?:\.\d+){3}', browser.version):
            raise ValueError('Unexpected browser identity')
        if path is None and browser.version != bundled_version():
            raise ValueError('Unexpected bundled Chromium version')
        return browser
    except BaseException:
        browser.close()
        raise
