# Royal Launch 17 · Local bug reports

## Reporting a rejected edit

1. Leave monitoring enabled in **Settings → Diagnostics**. Try the edit.
2. Choose **Settings → Report a bug**. Describe what happened, the steps and what you expected.
3. Select **Include failed actions**. Check the latest failure shown below it. For the best chance of reproducing it, also choose **Attach map at last failure**. Choosing **Attach current map** instead includes your later edits. Only one map can be attached.
4. Choose **Download report**, review the JSON and send it manually. **Copy summary** copies the build and your notes only. If clipboard access fails, copy the selected text. Closing the form discards its notes.

You can also include these attachments through **Settings → Diagnostics → Export diagnostics** without writing notes. Nothing is uploaded. Seeds remain a separate choice. An attached earlier map may contain things you have since removed.

## Data and limits

The normal report retains the RL-16 diagnostics format. The bug form adds `feedback` with actual, steps and expected text. Both exports omit `failedActions`, `archive` and `reproduction` until you select the corresponding options. Permissions reset on use, close and reload. A new failure or changed map invalidates pending history permission.

Royal Watch holds up to 12 recent rejected editor requests for this map in tab memory while monitoring is enabled. **Clear** removes the history, and replacing the map starts a new history. Disabling monitoring stops new observations. Failed actions never enter lag storage, map saves or Undo. The existing lag store can span maps. The recorder holds one immutable document reference for the latest rejection and only serializes it for an approved download.

Failed actions can include private text, object IDs, raw error details, causes, requested coordinates, geometry and flags. For an ordinary building translation, `targets` includes the transform origin and requested destination. For polygons the anchor is the bounds center. For groups the targets list is limited to 32, while supported requests retain the full ID list. The error shown on screen can be a shorter explanation than the engine message.

The history is bounded by a 131,072-character row budget. Large requests, malformed values and embedded file payloads may retain only diagnostic evidence. A failure during Apply is evidence only. Warnings without a submitted edit, general runtime faults and Studio failures do not generate replay commands. They may still appear in the ordinary diagnostics. No replay is guaranteed for failures dependent on UI state, prior history, timing or resources.

## Maintainer replay

From Source, build the pinned editor using Node 24.24.0. Use Playwright 1.62.1 with installed Firefox or Chromium. Set CHROMIUM to a separate executable if needed.

```bash
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-17.html
node tests/rl17/replay.cjs "$f" /path/to/report.json firefox
```

The helper checks the build and attached revision, opens the supplied archive through the normal importer in a disposable offline browser, then submits only the latest supported request for preview. Indexed operations receive a fresh vertex reference. It compares the error code and exact engine message and checks project and Undo integrity. If the preview succeeds it is cancelled. No request is applied. Reports are input data only.

## Focused checks

```bash
set -eu
f=artifacts/preview/MappoStudio-RL-17.html
for browser in firefox chromium; do
  node tests/rl17/report.cjs "$f" "$browser"
  bash tests/rl17/previous.sh "$browser"
done
```

The offline checks cover a real Q-drag collision, a later edit, replay on the earlier map, rejection of a mismatched revision, bounded history, stale permissions, independent attachments, keyboard dismissal, clipboard fallback, narrow layout, Clear, monitoring and map replacement. The second command runs the existing RL-16 diagnostics cases against the current milestone and pin, including consent, failed download, eight Studio seeds and redaction. Neither test sends a report.
