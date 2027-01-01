# MappoStudio · RST-14A through RST-14C

Local development build, 0.4.0-dev and Schema 12. No changes to project, preset or Royal Watch formats.

- **RST-14A** protects local Generation Studio changes before rebuilding a draft. Declining, cancelling or restoring a failed generation preserves the last preview and Undo. A successful replacement starts fresh. Presets store generator settings and seeds. Use world and save the map to keep hand edits.
- **RST-14B** keeps the previous distinct desktop map across repeat saves and camera movement. Same-name recent files have numbered labels and a native folder check. Cancelling keeps the existing save destination. A pending label protects close even before blur. Undo back to saved content retires the session's stale reminder without deleting checkpoints.
- **RST-14C** identifies new incident and feedback reports as RST-14C, retains recognized historical build identifiers and explains local retention. File failures have their own heading. Attachments remain opt-in.

## Focused checks

See [RST-17](../rst17/README.md) for the current preview selector. The rst14c-browser-chromium job runs the Studio, diagnostics and manual wealth checks against the verified editor. Every script checks the selected digest before launch. A failure stops the job. Historical report checks retain their original browser labels and camera counters.

For a focused run, use npm run build:preview and npm run verify:preview. Run the following from the source root with Playwright and Chromium installed. CHROMIUM optionally selects a local Chromium executable.

```sh
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
node tests/rst14c/studio.cjs "chromium" "$app" || exit 1
node tests/rst14c/diagnostics.cjs "$app" chromium || exit 1
node tests/rsc01/browser.cjs chromium "$app" --current || exit 1
npm --prefix desktop test
```

In the full checkout use the desktop Linux checks with pinned Electron. The native case covers repeat Save, detached previous copies and same-name confirmation. Linux smoke and Windows qualification each run labelGuard then cleanRestart with the same isolated profile. The separate `first` scenario checks the build identity in desktop text and JSON reports, retention disclosure and default attachment exclusions.

Windows x64 is an unsigned test package. RST-13 hardware qualification remains deferred. Use disposable maps and a fresh extraction folder. Keep independent copies outside the build folder.
