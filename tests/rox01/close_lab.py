"""Send the normal Close request to the hidden QA window of our own child."""
import ctypes
from ctypes import wintypes
from pathlib import Path
import sys

pid = int(sys.argv[1])
exe = Path(sys.argv[2]).resolve(strict=True)
if exe.name != 'mappostudio-rox.exe' or not (exe.parent / '.rox-test-folder').is_file():
    raise RuntimeError('Expected an isolated QA copy')

kernel = ctypes.WinDLL('kernel32', use_last_error=True)
gui = ctypes.WinDLL('user32', use_last_error=True)
kernel.OpenProcess.restype = wintypes.HANDLE
kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
kernel.QueryFullProcessImageNameW.argtypes = [
    wintypes.HANDLE, wintypes.DWORD, wintypes.LPWSTR, ctypes.POINTER(wintypes.DWORD)]
kernel.CloseHandle.argtypes = [wintypes.HANDLE]
process = kernel.OpenProcess(0x1000, False, pid)  # Query this child's image name only.
if not process:
    raise ctypes.WinError(ctypes.get_last_error())
try:
    size = wintypes.DWORD(32768)
    path = ctypes.create_unicode_buffer(size.value)
    if not kernel.QueryFullProcessImageNameW(process, 0, path, ctypes.byref(size)):
        raise ctypes.WinError(ctypes.get_last_error())
    if Path(path.value).resolve() != exe:
        raise RuntimeError('Different test process')

    ids = []
    callback = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    gui.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    gui.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    gui.EnumWindows.argtypes = [callback, wintypes.LPARAM]
    gui.PostMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]

    @callback
    def on_window(hwnd, _):
        owner = wintypes.DWORD()
        gui.GetWindowThreadProcessId(hwnd, ctypes.byref(owner))
        if owner.value == pid:
            title = ctypes.create_unicode_buffer(256)
            gui.GetWindowTextW(hwnd, title, len(title))
            if 'ROX Lab' in title.value:
                ids.append(hwnd)
        return True

    gui.EnumWindows(on_window, 0)
    if len(ids) != 1:
        raise RuntimeError('Expected a single ROX Lab window in the QA copy')
    if not gui.PostMessageW(ids[0], 0x0010, 0, 0):  # WM_CLOSE
        raise ctypes.WinError(ctypes.get_last_error())
finally:
    kernel.CloseHandle(process)
