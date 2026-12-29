"""Test the exact extracted EXE on a disposable GitHub-hosted Windows runner."""
from contextlib import contextmanager, nullcontext
import ctypes as ct
from ctypes import wintypes as wt
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
import zipfile

from distribution import EXE, FFMPEG, ROOT, inventory, json_bytes, node, require, sha, verify


def main_window(pid, title):
    user = ct.windll.user32
    handles = []
    callback = ct.WINFUNCTYPE(wt.BOOL, wt.HWND, wt.LPARAM)
    user.GetWindowThreadProcessId.argtypes = [wt.HWND, ct.POINTER(wt.DWORD)]
    user.GetWindowTextW.argtypes = [wt.HWND, wt.LPWSTR, ct.c_int]
    user.IsWindowVisible.argtypes = [wt.HWND]
    user.IsHungAppWindow.argtypes = [wt.HWND]

    @callback
    def inspect(hwnd, _):
        owner = wt.DWORD()
        user.GetWindowThreadProcessId(hwnd, ct.byref(owner))
        if owner.value == pid and user.IsWindowVisible(hwnd):
            text = ct.create_unicode_buffer(512)
            user.GetWindowTextW(hwnd, text, len(text))
            if text.value == title and not user.IsHungAppWindow(hwnd):
                handles.append(hwnd)
        return True

    require(user.EnumWindows(inspect, 0), 'Could not inspect Windows desktop')
    require(len(handles) <= 1, 'Duplicate main windows')
    return handles[0] if handles else None


def launch(exe, title, second=False, on_visible=None):
    start = time.monotonic()
    app = subprocess.Popen([exe], cwd=exe.parent)
    try:
        deadline = time.monotonic() + 60
        while time.monotonic() < deadline:
            require(app.poll() is None, 'Application exited during startup')
            window = main_window(app.pid, title)
            if window:
                if on_visible:
                    on_visible((time.monotonic() - start) * 1000)
                break
            time.sleep(.25)
        else:
            raise TimeoutError('Expected visible MappoStudio window')
        if second:
            subprocess.run([exe], cwd=exe.parent, timeout=25, check=True)
        time.sleep(2)
        require(app.poll() is None and main_window(app.pid, title) == window,
                'Main window did not survive startup or second instance')
        require(ct.windll.user32.PostMessageW(wt.HWND(window), 0x0010, 0, 0), 'WM_CLOSE failed')
        require(app.wait(timeout=25) == 0, 'Application shutdown failed')
    finally:
        if app.poll() is None:
            app.kill()
            app.wait(timeout=15)


@contextmanager
def sharing_lock(profile):
    # Deny all file sharing on this one disposable fixture, never a user's map.
    target = profile / 'Locked map.mappo.json'
    original = (Path(__file__).resolve().parents[1] / 'tests/fixtures/rst04-willowmere.mappo.json').read_bytes()
    target.write_bytes(original)
    create = ct.windll.kernel32.CreateFileW
    create.argtypes = [wt.LPCWSTR, wt.DWORD, wt.DWORD, wt.LPVOID, wt.DWORD, wt.DWORD, wt.HANDLE]
    create.restype = wt.HANDLE
    handle = create(str(target), 0x80000000, 0, None, 3, 0, None)
    require(handle != wt.HANDLE(-1).value, 'Windows lock fixture unavailable')
    try:
        yield
    finally:
        require(ct.windll.kernel32.CloseHandle(wt.HANDLE(handle)), 'Cannot release test lock')
    require(target.read_bytes() == original, 'Locked original changed')


def run(archives, artifact, work):
    require(sys.platform == 'win32' and os.getenv('RUNNER_ENVIRONMENT') == 'github-hosted',
            'Windows smoke tests require a disposable hosted runner')
    require(not (Path(os.environ['APPDATA']) / 'MappoStudio-RST-02').exists(),
            'Refusing to use an existing desktop profile')
    work.mkdir()
    package = work / ROOT
    record = verify(archives, artifact, package)
    editor = record['build']['editor']
    title = editor['name']
    launch(package / EXE, title, second=True)
    launch(package / EXE, title)
    print('PASS packaged EXE startup, single instance, clean exit and relaunch')

    # Dialog automation belongs only to a separate host with the same FFmpeg DLL.
    # Run the unmodified ASAR and HTML from the actual package on Windows.
    host = work / 'host'
    with zipfile.ZipFile(node('desktop/packaging/runtime.cjs', 'win32', archives)) as z:
        z.extractall(host)
    node('desktop/packaging/runtime.cjs', 'win32', archives, 'install-ffmpeg', host)
    require(sha(host / FFMPEG['member']) == record['files'][FFMPEG['member']], 'Wrong host FFmpeg')
    resources = package / 'resources'
    shutil.copyfile(resources / editor['filename'], host / 'resources' / editor['filename'])
    driver = Path('desktop/tests/runtime.cjs').resolve()
    cases = {'native':'File operations', 'compat':'Map upgrade', 'reopen':'Map upgrade',
             'labelGuard':'Labels', 'cleanRestart':'Labels',
             'first':'Recovery', 'restore':'Recovery', 'locked':'Sharing', 'probe':'Mixed',
             'studio':'Preset', 'guard':'Crash'}
    for mode, subdir in cases.items():
        profile = work / subdir
        profile.mkdir(exist_ok=True)
        entry = driver.with_name('guard.cjs') if mode == 'guard' else driver
        with sharing_lock(profile) if mode == 'locked' else nullcontext():
            result = subprocess.run([host / 'electron.exe', entry, resources / 'app.asar', profile, mode],
                                    capture_output=True, encoding='utf-8', errors='replace', timeout=155)
        require(result.returncode == 0, 'Electron scenario failed: ' + mode)
        # A GUI subsystem executable need not inherit a console on Windows.
        evidence = json.loads((profile / (mode + '.result')).read_bytes())
        require(evidence == dict(mode=mode, platform='win32', electron=record['build']['electron']),
                'Wrong or incomplete Windows scenario')
        print('PASS', mode)
    require(inventory(package) == record['files'], 'Installation changed during smoke test')
    receipt = dict(source=record['build']['source'], run=record['run'], producer=record['producer'],
                   attempt=os.environ['GITHUB_RUN_ATTEMPT'], zipSha256=record['zipSha256'],
                   exe=True, singleInstance=True, relaunch=True, scenarios=list(cases),
                   dialogs='simulated', signed=False, published=False)
    (work / 'windows.json').write_bytes(json_bytes(receipt))


if __name__ == '__main__':
    run(*(Path(arg).resolve() for arg in sys.argv[1:]))
