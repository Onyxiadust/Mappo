# Royal Velocity XVI · local verification

The [current Chromium replay guide](../rdg05/chromium.md#fixtures-and-worker-starts) includes the equivalent on the selected editor.

Run from Source with Node 24. The comparison tests require the previous RVXV-10 standalone. Rebuild that version from a **separate** extraction with the supplied reverse patch if needed. Keep both outputs in separate directories. These tests verify the input hashes before use.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVXVI-10.html
old=../../previous/Source/artifacts/preview/MappoStudio-RVXV-10.html
t=tests/rvxvi10
d=$(mktemp -d)
node "$t/engine.mjs"
node "$t/fit.mjs" "$old"
node "$t/ownership.mjs"
node tests/rvxiv01/worker.mjs
node "$t/density.cjs" "$app" full
CONTROLLED=1 node "$t/timing.cjs" "$old" baseline >"$d/before"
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
