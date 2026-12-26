# RW-17 · Protect work through Save, Open and Reload

Repair batch 02 covers HIS-03, HIS-04, HIS-08, HIS-19 and UI-19. MappoStudio remains at 0.4.0-dev, Schema 12. The file format, recovery opt-in and limits are unchanged.

## Try it

Open a saved map, rename a building Clock Tower and save a copy. Rename it Spa. After interacting with the editor, reload the tab and choose to stay. Spa and both Undo entries should survive. Undo both edits to get back to the opened file. Reloading should now be quiet. A browser may suppress exit prompts, especially before interaction. Save important work explicitly.

Save includes the current camera and accepted edits. While an artwork pack is staged or in Review, Save warns that pending edits were excluded. Apply it before saving to include its artwork. A download request cannot prove the browser wrote the file, so opening a saved copy establishes the clean baseline. A generated or recovered city still needs a copy.

Switch cities and inspect Diagnostics. Including the map in a report requires a fresh choice. Restoring local recovery also requires fresh confirmation, including when the checkpoint changes. The setting to create checkpoints stays independent. A checkpoint can contain at most 1 MiB.

## Replay the focused checks

Run from the project root or the supplied Source directory with Node 24.24.0. The last four commands use Playwright and its installed browsers, one at a time. Set CHROMIUM to the executable path if using a system installation. The tests open the local file offline.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-17.html
pin=$(node -p 'require("./tests/rw17/reference.json").sha256')
node --test tests/rw17/guard.test.mjs
node --expose-internals tests/rw17/name.cjs "$app" "$pin"
node --expose-internals tests/rw17/capacity.cjs "$app" "$pin"
node --expose-internals tests/rw17/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/rw17/browser.cjs "$app" "$pin" chromium
node --expose-internals tests/rw17/studio.cjs "$app" "$pin" firefox
node --expose-internals tests/rw17/studio.cjs "$app" "$pin" chromium
```

The capacity test uses a real document. It checks a roof edit with 41 bytes left before camera data, the exact 20 MiB boundary, a one-byte excess, retained Redo and reopening. It also checks camera changes between Review and Apply. Save checks again in case a later camera position needs more space. The name test covers unpaired surrogates, the complete dragon emoji and the original city's history.

The full workflow runs rw17-capacity, rw17-save-firefox and rw17-save-chromium separately. The Studio check verifies the local 218-to-173 building edit, Undo and closing the dialog. The editor checks exercise actual navigation and cancelled native browser warnings, plus clean Undo, artwork, report and recovery controls.
