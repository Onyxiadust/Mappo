# RL-12B · Direct deletion review

Select an object and choose **Review deletion** in the footer. Check the affected objects, then choose **Cancel** or **Apply**. This supersedes the More menu instructions in the earlier RL-12 guide.

The compact object and road cards have no More menu. Its other actions have no new location. Existing primary controls and independent shortcuts are unchanged. Deletion still uses the existing selection permissions, road checks and confirmation flow. Tall cards can use more of the available map height and scroll on smaller screens.

## Focused checks

From the source folder, use Node 24.24.0 and Playwright 1.62.1 with Firefox and Chromium installed. Set CHROMIUM if a custom executable is needed.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-12B.html
for engine in firefox chromium; do
  node tests/rl12b/popup.cjs "$f" "$engine"
  node tests/rl12/language.cjs "$f" "$engine"
  node tests/rl13/controls.cjs "$f" "$engine"
done
```

The popup check selects six objects on High Pass at 1366 × 768. It checks the first footer button, confirms the old controls are absent and cancels road and lake reviews. The language check covers building review, cancellation, Apply and Undo. The controls check covers shortcuts and their reference sheet.
