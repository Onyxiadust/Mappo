# RST-12 · Windows qualification

MappoStudio 0.4.0-dev, Schema 12. Run tests with disposable copies. Keep RST-09 available for rollback. The [desktop guide](../../desktop/START-HERE.txt) describes file handling and [RST-09](../rst09/README.md) describes the two recovery slots.

## Changes

RST-10 rechecks the staged file, destination identity, writable flag, digest and editor session before retrying a blocked replacement after 40 and 120 ms. A failed final replacement attempts to put the previous successful backup back. Neither a double failure during rollback nor another writer racing the final rename can be ruled out. Keep one writer and a separate backup. A missing profile stops startup with a short message. A monitor disconnect or restore can bring an unreachable title bar back into the primary work area.

RST-11 validates the exact incoming immutable map text once in the main process. It still checks the existing map and staged bytes. Saving to the most recent destination no longer rotates the history identifier or rewrites the index. In Settings → Diagnostics choose **Save desktop report** and a new text filename. The main process writes a fixed summary of this session. The file contains version and OS details, window display, GPU status, process working sets, failure counts, Studio worker observations and elapsed times. It omits paths, map contents, usernames and device identifiers. Studio observations depend on Royal Watch being enabled. Memory samples are bounded to 121 entries, normally every 30 seconds plus explicit reports. The first sample includes startup. Windows working sets can overlap. The 256 MiB flag is a cue to compare the same scene after warm-up, not a leak diagnosis. The two report buttons are independent and nothing is uploaded.

Timing labels cover process start to first window, renderer navigation to initial map admission, editor preparation, disk reads, publication including backups, backup preparation alone and successful checkpoint creation through verification. Some intervals overlap. The native dialogs themselves are not timed in these counters.

## Local Windows runs

Use a disposable standard Windows x64 account on a quiet PC, Python 3.11 or newer, Node 24.24.0 for editor identity verification, the trusted source checkpoint and the matching RST-17 candidate ZIP. Keep Windows protections on. The test host also needs the unmodified **electron-v45.8.2-win32-x64.zip** from the pinned Electron release. For the Chromium FFmpeg candidate, put **ffmpeg-v45.8.2-win32-x64.zip** from the same release beside that runtime ZIP. The runner verifies the candidate and both inputs. RST-09 comparison needs the frozen owner ZIP with SHA-256 3c81754d11ad7a3f32152554d2500c91112e7ec02661f9a99231df9d25c76f5a. Use the candidate checkpoint's own Evidence/distribution.json. When running from a repository, pass --receipt with the matching trusted distribution record.

Use the direct local distribution ZIP **MappoStudio-win32-x64.zip**. From the extracted Source folder, adjust paths for your local copies.

**Window visibility.** The `verify` command checks the files without launching the application. Interactive tests including `smoke` and `launches` can open visible windows and take focus. Use a dedicated test session for these runs.

```powershell
$test = 'desktop/tests/qualification/windows.py'
$zip = 'C:\QA\MappoStudio-win32-x64.zip'
$runtime = 'C:\QA\electron-v45.8.2-win32-x64.zip'
$prior = 'C:\QA\MappoStudio-RST-09-Windows-x64.zip'
py -3 -B $test verify $zip $runtime --baseline $prior
py -3 -B $test smoke $zip $runtime --output Smoke
py -3 -B $test upgrade $zip $runtime --baseline $prior --output Upgrade
py -3 -B $test compare $zip $runtime --baseline $prior --hz 60 --output Compare
py -3 -B $test cycles $zip $runtime --output Cycles
```

Use a new output folder for each run. Set the actual refresh target before measuring. Use the same command with recovery, launches, mixed or idle for the remaining tests. The smoke and launches cases start the actual executable. Each needs a fresh account or a restored clean VM snapshot, since they refuse an existing MappoStudio profile. Do not remove your own profile. The executable can leave its disposable profile behind. The other cases use the packaged main archive and exact HTML inside the matching Electron test host with scripted dialogs. No test controls are compiled into the product.

| Case | Evidence |
| --- | --- |
| smoke | Two EXE launches, second instance, shutdown, mixed edits, files, preset, real Windows sharing denial, renderer loss and explicit recovery |
| upgrade | RST-09 save → candidate open and candidate save → RST-09 open with matching project contents |
| compare | Two pairs per build in reversed order. High Pass after reopening and a warm selected building. Forty actions each. First 90 consecutive active callback intervals per motion test. Target Hz must match the display. |
| cycles | 100 edit/save/reopen cycles, 50 seeded small API generations, 2,000 moves and labels, 500 terrain edits, 500 single river corner changes, 1,000 undo/redo operations, 5,000 camera inputs, 50 PNG exports |
| recovery | 25 forced renderer losses with applied map and uncommitted Studio draft in separate profiles |
| launches | 50 real EXE starts and clean exits, including a second launch attempt. Window detection polls every 250 ms. |
| mixed | Four hours of repeated mixed work and memory sampling |
| idle | Eight hours with minute samples, end-state comparison and process CPU |

Run expensive lanes separately. Stop on crashes, hangs, lost input, malformed output, wrong project contents or a mismatched build. Preserve the failed attempt. A missing output or incomplete status is unqualified. Inspect working sets by process at equivalent scenes after warm-up. Compare CPU and process counts, profile footprint, handle counts and post-exit orphan processes manually on Windows. Time budgets are engineering targets. A short run or a successful process exit cannot establish endurance. Labels and selection are measured through two animation callbacks after dispatch. A callback is not a physical presentation timestamp. The paired analysis uses the existing RDG-03 assessor. Keep raw reports for review.

## Physical Windows review

1. Extract into a fresh folder. Check offline launch, minimize and restore, Alt+F4 and cancellation, second launch, shutdown during save, sleep and wake during generation, and closing a dirty project with an active Studio draft. Never force shutdown on a real project.
2. Use real open, save, PNG, report and preset dialogs with Unicode names and cancelled picks. Check a read-only copy, a disconnected destination and a competing writer. Use disposable quota fixtures rather than filling a real drive.
3. At 720p, 1080p, 1440p, 4K, 5120 × 1440 and 7680 × 2160, check selection, edge cards, keyboard focus, native dialogs and the Studio. Try 100–200% scaling, move across mixed DPI displays and disconnect a secondary monitor. Confirm GPU compositing and inspect performance on both discrete and integrated GPUs.
4. Check previous-version preferences and checkpoint recovery on a disposable profile. For rollback, close the candidate and open a copy of a compatible map in RST-09. Compare buildings, terrain, tags, roads and relationships. A pre-write backup does not replace a separate user backup.
5. Compare cold and repeat launch, steady editing, memory and true display smoothness on physical PCs. Retain separate observations for each host, power mode and resolution.

## Qualification boundary

Use the normal preview build and verification, desktop checks and deterministic dual package build. The existing Windows workflow driver adds four cases without expanding ordinary push routing. The checks in desktop/tests/qualification stay out of the package. Full hosted qualification, Security Sentinel, real Windows and physical evidence, unsigned build review and separate publication approval remain outstanding until individually recorded for the exact candidate. Never infer a pass from missing evidence.
