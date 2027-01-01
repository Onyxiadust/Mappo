# RCO-08 paired editor timings and browser memory

For the selected editor, use [the current memory and steady-state comparison](../rdg03/README.md#large-map-memory-and-repeated-card-selection). The commands below use historical HTML files. A new run exercises those inputs in Chromium. The preserved reports and original acceptance decisions retain their original browser identities.

## Repaired preview at the RCO-08 digest

Use the Linux prerequisites below and a new output folder. Run from the project root. REF is the verified RRS-05 file and C is the archived RCO-08 standalone. Verify the captured measurements against the other independent copy of RCO-08. These checks require that checkpoint's exact bytes.

```sh
python3 -Bu tests/rco08/qualification.py "$REF" "$C" "$E/qualification.json"
python3 -B tests/rco08/qualification.py "$REF" "$SECOND_COPY" "$E/qualification.json" --verify
```

This runner retains the original target checks and metric limits. It records each Chromium launch separately. The additional matched-cache review below belongs to the original Westmarch evidence. Keep that review separate from new captures.

## Initial editor at the RCO-07 digest

Run on a quiet Linux host with Python 3.12, psutil 7.2.2 and the Chromium build bundled with Playwright 1.62.0. Set CHROMIUM only to select a local copy of that exact build. From the source root, point REF to the sealed RRS-05 standalone and C to the cleanly built preview. E must have an unused report path. A live measurement takes several minutes and automatically rechecks initial flags. The second command verifies the recorded evidence without launching a browser.

```sh
python3 -Bu tests/rco08/performance.py "$REF" "$C" "$E/performance.json"
python3 -B tests/rco08/performance.py "$REF" "$C" "$E/performance.json" --verify
```

Both HTML inputs are hash checked. The direct build must match the RCO-07 editor digest. The existing RRS timing probe runs inside temporary copies, with byte recovery and loaded inline-script checks. The original files remain unchanged. Uninstrumented UI, worker, archive, picking and pixel tests are separate. This measurement covers trusted input through the editor's response and settled draw. It cannot time GPU display.

## Trial order and sampling

Each browser runs four fresh launches in reference, candidate, candidate, reference order. This balances first and second position within paired launches. Each launch has one offline page, 1280 × 800 viewport and DPR 1. As in the [serial memory qualification](../rco06/memory.md), one process tree must exit before the next starts. The driver must have a single browser child throughout measurement.

Each launch opens Old Trails and then Westmarch. Each map gets one recorded unscored warmup followed by two scored trials. Per map, browser and build this yields four scored trials across two launches. Every trial includes a 48-step middle drag, 24 wheel inputs, hover, opening an object card and switching it to another object. Reset operations synchronize on animation frames. The camera probe checks the pose and revision, visible motion, restored layers and 240 ms of quiet. The pointer probe requires trusted events, exact hovered and selected IDs, a visible card, the expected previous card and unchanged revision.

Each scored trial uses two opening targets from the frozen RV5 list. The paired build must use the same targets, including the same next available switch after each open. Each build contributes 16 hovers, eight fresh opens and eight switches per map and engine. The warmup uses the last opening target and a permitted switch.

## Scoring

- Hover runs through the next animation frame after hover work. Open and switch run from pointer press to two frame callbacks after the corresponding object card appears. Synchronous work and intermediate ready times remain in the traces.
- Pan and wheel draw distributions use the duration of each moving render call during input. Each trial contributes one settling duration per gesture from its last trusted input to the final completed draw.
- Each scored trial contributes one sampled peak proportional set size (PSS) in MiB across all gestures and interactions. The RCO-01 sampler waits 150 ms between readings of the browser and its descendants. It may miss shorter peaks. Startup and import diagnostics are kept separately. This measures browser processes, including native memory.
- For each browser, map and metric, use the [RCO-01 limits](../rco01/performance/README.md). Compare median and nearest-rank p95 to their respective reference values plus the largest of three median absolute deviations, 10% of the median and 2 ms. PSS uses three deviations, 5% and 8 MiB. With four trials or eight card events, p95 is the maximum. No outliers are discarded.

Any initial overage triggers two new sessions for the affected engines, reversing launch order in the second session and restoring it in the third. Repetition of the same browser, map, metric and statistic in at least two sessions blocks acceptance and exits with code 2. A functional failure stops qualification. Replay recomputes every score and decision, including controls for missing trials, process reuse, failed shutdown, wrong browser versions, false PSS, failed restoration, missing targets, hidden cards, stale revisions and a synthetic switch slowdown.

## Historical Firefox Westmarch control review

Preserve the original mixed-run report and its exit code 2. Its four repeated p95 overages were hover, open, switch and pan settling on Firefox Westmarch. The cold-to-warm transition did not give the two browsers the same starting state. All six historical launches recorded full native wheel paints on the warmup and the first scored trial, then a hit. All six candidate launches recorded one native paint followed by two hits. The first scored pointer sequence began 1,176–1,835 ms after the last wheel event in the reference and 673–825 ms after that event in the candidate. Those intervals did not overlap. The second trial also starts with different recent rendering workloads.

The slowest recorded switch took 662 ms, of which 653 ms elapsed before the card mutation was observed. The slowest open took 467 ms, with 414 ms following the mutation. These delays were real in those sessions. Neither the probe nor the additional pointerup and animation-frame diagnostic identifies a single cause. The card and selection handlers have the same parsed structure in both builds. In the separate instrumented diagnostic the old editor itself took 406 and 357 ms to settle after warm pans. That pair is diagnostic only. It contributes no acceptance samples.

Apply the original [RCO-01 rule for inconsistent controls](../rco01/performance/README.md). Use fresh launches. Keep the original files, inputs, gesture spacing, trial count, targets, warmup and thresholds. Retain the exact previously timed first pan, zoom and two pairs of clicks as a separate measured transition in every Westmarch launch. The new test adds two explicit elapsed-time checks from the last wheel input through the first and second card switches. It retains every intermediate event including individual card times. Neither a fast zoom nor an aggregate card average can substitute for the subsequent per-operation tests.

After this transition, require both versions to reach each scored pan and wheel endpoint without another full native draw. Score all original statistics for four warm trials on each map. Preserve the old launch order, reverse it for the second session, and restore it for the third if any first-round limit is exceeded. Repeated overages in this recheck or a mismatched cache state block the switch. A successful warm result cannot establish that no individual interaction can stall immediately after a zoom. Review those raw timings separately. The earlier mixed run remains a failing observation. Its first control follow-up stopped during the third session on unmatched cache state before saving a full report. Only the log and an incomplete status record survive for that follow-up. Do not use this follow-up for unrelated failures or suppress its status.

```sh
python3 -Bu tests/rco08/steady.py "$REF" "$C" "$E/performance.json" "$E/steady.json"
python3 -B tests/rco08/steady.py "$REF" "$C" "$E/performance.json" "$E/steady.json" --verify
```

## Inclusive check

The first timed pan comes before the asymmetric wheel. Preserve that pan and every measured card and hover on the transition. Also score these four metrics in a second view of the same fresh sessions. Include the transition and the two warm trials exactly once each. This yields six settles, twelve opens, twelve switches and twenty-four hovers per version per session. The initial timer for each trial starts in the same place as the original. Confirm the order from recorded event timestamps. Confirm the exact full-paint counts for all four pan and wheel passes. Never substitute an earlier wheel or an aggregate elapsed time for a slower individual card response. Require both the matched and inclusive checks to pass separately with the original overage rule. A first-round inclusive flag requires confirmation even when matched results alone look clean.

```sh
python3 -B tests/rco08/combined.py "$E"
```
