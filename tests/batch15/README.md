# Batch 15 · Align placement, numeric controls and review

Building placement accepts signed angles from −360° to 360°. Leaving the angle field rounds both the displayed angle and the placement request to three decimal places. The engine still rejects out-of-range requests. Arrow keys advance from the current signed or fractional value. Dimensions must be at least 0.01 m before projection. A minimal adjustment for floating-point subtraction keeps a valid footprint at that threshold within the existing engine rules.

On screens up to 760 CSS pixels wide, Settings opens building controls and Preview folds them away. Place is available with the controls folded. The preview stays at the same map location. Keep placing resumes after accepting the exact placement review, including associated road changes.

## Regression checks

Use Node 24.24.0 and Playwright 1.62.1 in the checkout or extracted Source folder. CHROMIUM can specify an installed Chromium executable. Browser checks load the local HTML offline.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-15.html
pin=$(node -p 'require("./tests/batch15/reference.json").sha256')
node --expose-internals tests/batch15/world.cjs "$app" "$pin"
node --expose-internals tests/batch15/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch15/browser.cjs "$app" "$pin" chromium
```

| Case | What to check |
| --- | --- |
| GEN-24 | Both tools advance from −90° to −89°. Check the rotated corners and saved rotation. |
| GEN-25 | Enter 360.0002°, blur and compare the result with 360° at the same point. Confirm a zero rotation in the archive. |
| GEN-26 | Validate 0.01 m at 0, 1, 10, 50, 75, a negative coordinate and both world edges. Reject smaller sizes and out-of-bounds sites. |
| GEN-27 | Try a blocked site, cancel a driveway review, then accept a seven-effect review. Verify one Undo entry and retained options. |
| GEN-28 | Test 390 × 740, 320 × 568 and 1280 × 800 with touch enabled. Compare the request sent to the worker with the saved origin and dimensions. |
| GEO-12 | Drag the former rotation location. Check that rotation remains available for an ordinary road and movement stays enabled on a bridge carrier. |
| GEO-13 | Check the pending 4.5 m proposal while the road and deck remain 4 m. Exercise both Cancel and Apply. |
| GEO-15 | Verify the slider, number and archived millimetres after arrow keys, Plus and direct entry at fractional elevations. |

The full checkout also tests bridge lifecycle and handle geometry. The three direct suites are batch15-placement, batch15-cards-firefox and batch15-cards-chromium. The touch cases use browser emulation.
