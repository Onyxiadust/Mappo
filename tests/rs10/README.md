# Royal Streets · focused verification

For [the current Chromium checks](../rdg05/chromium.md#additional-studio-replays), add `--current` to the browser command and use the selected preview. Each invocation runs both local Undo and editor handoff in separate browser processes. The following examples use this historical checkpoint.

Use Node 24 from the Source folder. The browser tests require Playwright and Chromium. The editor runs offline. The tests pin the current HTML before running.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RS-10.html
node tests/rs10/streets.cjs "$app"
node tests/rs10/browser.cjs chromium "$app"
node tests/rs10/browser.cjs chromium "$app" --large
```

The worker test uses the same seed for each adjustment and checks three density values across five maps. Each Town line gives the fixture index and settlement number, followed by rows for 0, 55 and 100. Each row records the road count change relative to the original, homes, original building records retained in the selected settlement including wings, and elapsed milliseconds. The worker test also checks ownership, access, unchanged regional geometry, later edits and invalid values.

The browser tests drive the actual range input, watch a continuous drag, check the number of generation jobs and compare pixels before and after Apply. One Chromium run checks Studio Undo. A separate run takes the adjusted small map into the main editor, edits a label, exercises Undo and Redo, and reopens the archive. The tests fix just the settlement panel seed after opening the supplied preset. The production editor retains random seeds and identifiers.

Timings are observations from individual actions, not a performance gate. A sketch is measured using two animation frames from the input. Release includes the pointer event, validation, rendering and Playwright observing the enabled preview. For a short worker smoke test, append `small` to the streets.cjs command.
