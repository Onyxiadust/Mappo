# Royal Velocity XVII · local verification

The [current Chromium replay guide](../rdg05/chromium.md#fixtures-and-worker-starts) includes the equivalent on the selected editor.

Run from Source with Node 24. The comparison tests require the previous RVXVI-10 standalone. Rebuild that version from a **separate** extraction with the supplied reverse patch if needed. Keep both outputs in separate directories. These tests verify the input hashes before use.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVXVII-10.html
old=../../previous/Source/artifacts/preview/MappoStudio-RVXVI-10.html
t=tests/rvxvii10
d=$(mktemp -d)
node "$t/engine.mjs"
node "$t/fit.mjs" "$old"
node "$t/ownership.mjs"
node tests/rvxiv01/worker.mjs
node "$t/density.cjs" "$app" full
CONTROLLED=1 node "$t/timing.cjs" "$old" baseline all trace >"$d/before"
CONTROLLED=1 node "$t/timing.cjs" "$app" candidate all trace >"$d/after"
node "$t/compare.cjs" "$d/before" "$d/after"
node "$t/yards.cjs" "$old" baseline "$d/yard"
node "$t/yards.cjs" "$app" candidate "$d/yard"
node "$t/reuse.cjs" "$old" baseline
node "$t/reuse.cjs" "$app"
node "$t/variants.cjs" "$app"
node "$t/matched.cjs" "$old" "$app"
```

Use an empty directory for CPU and coverage measurements. Run them separately from elapsed-time measurements. Profile samples are inclusive and overlap across nested functions.

```bash
mkdir "$d/coverage"
node --cpu-prof --cpu-prof-dir="$d" --cpu-prof-name=worker.cpuprofile "$t/timing.cjs" "$app"
NODE_V8_COVERAGE="$d/coverage" node "$t/timing.cjs" "$app"
node "$t/profile.cjs" "$app" "$d/worker.cpuprofile" "$d"/coverage/*.json
```

Use Playwright with local Chromium. Set CHROMIUM to the browser executable for a system Chromium. Browser automation stays offline. Repeat the first three commands with "$old" and baseline in place of "$app" and candidate. Keep the same viewport, browser version, recipe and review delay.

```bash
FIXED=1 REROLL=1 node "$t/interaction.cjs" chromium "$app" candidate
FIXED=1 IMMEDIATE=1 node "$t/interaction.cjs" chromium "$app" candidate
FIXED=1 node "$t/interaction.cjs" chromium "$app" candidate
WIDE=1 DIRTY=1 OBSERVE=1 FIXED=1 IMMEDIATE=1 node "$t/interaction.cjs" chromium "$app" candidate
 node "$t/browser.cjs" "chromium" "$app"
 node "$t/survey.cjs" "chromium" "$app"
```

The worker timing fixture defaults to production identifiers. CONTROLLED fixes its private clock and allocation sequence to compare actual archive bytes. The auxiliary digest covers the parsed document, plan, ownership and wild instances. The browser fixture controls only single-word recipe rolls. Its first-edit interval includes a full export to locate the target. The review interval is outside both active waits. Wide, dirty and observed runs are functional checks. Their timings include consent automation and extra instrumentation.

The variant probe uses isolated in-memory copies of the verified script. It disables each selected optimization in turn to challenge output equivalence. The yard fixture uses a shared, detached scene in both versions. Neither fixture changes the delivered artifact. A single run of either fixture cannot establish a performance distribution.

## Detached host and rendering comparisons

Run these inside the same shell as the initial commands.

```bash
node "$t/audit.cjs" "$old" baseline >"$d/before-audit"
node "$t/audit.cjs" "$app" candidate "$d/before-audit" >"$d/after-audit"
node "$t/pressure.cjs" "$old" "$app"
```

The debugger probe sets local breakpoints at the reader handoff and after each edit probe in the verified worker. It compares 35 pairs of documents and render plans, adoption work, fact statistics and probe decisions. It keeps identities and the clock deterministic in the test process. Use the audit for correctness only. The Chromium test samples the page after garbage collection, excluding worker heaps and graphics allocations. It compares rendered canvas output, exercises zoom and pan and checks that closing during generation leaves the original project unchanged.

The negative tests cover malformed strings, duplicate decoded keys, invalid addresses, stage meter exhaustion, modified geometry, stale relationships, rejected street and hillside proposals, late duplicates near capacity and ordinary independent revalidation. The normal editor, file reader and generation worker use the same Engine F modules. The Studio opener is selected by the landscape profile.

For a quick exact pixel comparison, run `PIXELS=1 node "$t/pressure.cjs" "$old" "$app" "$old"`. The harness uses repeatable 16-byte namespace allocations inside the isolated test page and its generation worker, with software canvas rendering. Its worker loads the editor's original script unchanged. The additional reference run distinguishes a product change from a nonrepeatable reference. Use `RANDOM_IDS=1` only to investigate the native variation that appears even between two instances of RVXVI-10. The timing and ordinary browser journeys use native identifiers. All identity controls are confined to test processes.
