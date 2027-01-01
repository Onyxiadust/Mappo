# Royal Launch · RL-01 through RL-10

This local preview builds on RVXIX-10. MappoStudio stays at 0.4.0-dev with Schema 12. The editor and portable preset formats are unchanged. Royal Diversity D15 approval covers RL-02 browser storage only.

## Try the new controls

Open Settings → Map recovery. Enable automatic checkpoints for this session. Wait for the protected revision before closing. Apply an edit, wait for the generation number to advance, and reopen the same file in the same browser profile. Choose the latest or previous checkpoint after confirming replacement. Use Save map to keep a separate portable copy. A browser may isolate local files, remove data or restrict storage. Opening a different download or profile can hide earlier checkpoints.

Recovery starts off. Existing copies remain until an accepted edit when enabled, or explicit clearing. Edits are coalesced for 750 ms. Only accepted map state is included. In-progress gestures, previews, history, unsaved Studio drafts and a queued or unfinished checkpoint can be lost. Recovery never confirms a manual save. The Studio X and Escape now prompt before discarding edited drafts.

The browser can store two independently validated generations up to the 20 MiB archive limit each, subject to quota. The database is mappo.local.checkpoints.v1 with keys 0 and 1 in slots. Existing localStorage copies stay readable when the database is empty. The first database write preserves the last valid legacy copy in the other slot. Where IndexedDB is unavailable the legacy two-key fallback retains its 1 MiB per-copy bound. Clear removes both formats after confirmation. A missing or damaged copy does not silently replace the active map. Retain your download before clearing, rolling back, moving files or changing browsers.

Use one editing tab. Both generations are shared across maps in the same storage area. A validated candidate replaces the older or invalid slot in a transaction after checking both previous values. A read-back confirms the write. Another tab changing the checkpoint invalidates the old restore approval. This provides no cross-tab editing lock. A quota failure leaves the prior database transaction intact and exposes a manual save.

## Automated checks on the exact offline preview

| Batch | Exercise and result |
| --- | --- |
| RL-01 | Reopened a 1,887-entity map using file controls in Firefox and Chromium. The two downloads matched in all domains and workspace except savedAt. |
| RL-02 | Verified large writes, both generations, legacy data, corruption fallback, quota rollback, manual downloads, fallback warnings, clear and cross-tab invalidation in both browsers. The large fixture exceeds 1 MiB. No claim of 20 MiB free space on every device. |
| RL-03 | Checked pending edits, stale file reads, replacement consent, cancellation, Save a copy and Studio discard. Forced a disposable Chromium renderer crash after verification and restored the entire accepted project in a new tab. OS shutdown and power loss remain untested. |
| RL-04 | Eleven bad imports refused per browser, including broken encoding, duplicates, unsupported schema versions, deep nesting, empty input and 20 MiB plus one byte. |
| RL-05 | Per browser, 73 commits, 55 undos and 48 redos across the editing suite. Includes roads, water, automatic bridge, buildings, tags, parcels, relief, region, appearance and history rollover. |
| RL-06 | Seed 27122026 exercised 48 randomized operations per browser. The wider suite checked 35 refusals, five cancellations and interrupted Q-drag. |
| RL-07 | Fifty worker requests. Regional validation now runs before cache access, including when no terrain validation precedes it. Checked seed endpoints, cached and fresh replay, settlement controls, malformed recipes, minimum dry, rugged and flooded worlds. The 6,000 m case tested terrain only. |
| RL-08 | Six fresh generation runs and 13 large-world loads on one Chromium page. The main page heap after collection grew 3,885 KiB from replacement one to twelve. Last four readings ranged from 55,608 to 55,758 KiB. Worker and GPU memory were outside this browser measurement. |
| RL-09 | Firefox 153 and Chromium 158 on Linux passed five profiles each, 1280 × 720 to 3440 × 1440 with emulated pixel ratios 1 to 2. Windows, branded Edge, physical scaling, monitor changes and hardware touchpad behavior remain open. |
| RL-10 | Twelve cycles of rapid zoom reversal, panning, replacement, 24 canceled reviews and 24 applied labels with history and state assertions. Bounded stress only. Multi-hour endurance remains open. |

These results support local evaluation. No hosted qualification or publication was performed.

## Reproduce

Use Node 24.24.0 and Playwright 1.62.1 with local Chromium binary. Run from Source in the delivered archive. Set CHROMIUM if a custom Chromium executable is needed. EDIT_SEED varies the randomized sequence. SOAK_CYCLES accepts 3 through 40 per run.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-10.html
m=../Evidence/river.json
node tests/rl10/generation.cjs "$f"
node tests/rl10/integrity.cjs "$f" "$m" "chromium"
node tests/rl10/recovery.cjs "$f" "$m" "chromium"
node tests/rl10/tabs.cjs "$f" "chromium"
node tests/rl10/studio.cjs "$f" "chromium"
ENGINE="chromium" node tests/rl10/editing.cjs "$f"
node tests/rl10/display.cjs "$f" "chromium" "$m"
node tests/rl10/soak.cjs "$f" "$m"
node tests/rl10/interruption.cjs "$f" "$m"
```

The last command deliberately stops a single test renderer in a new disposable Chromium instance. It never attaches to an existing user browser.

On a Windows host with Playwright Chromium installed, use the same verified HTML and fixture. Run the following from Source in PowerShell.

```powershell
node tests/rl10/display.cjs artifacts/preview/MappoStudio-RL-10.html chromium ../Evidence/river.json --desktop
```

For physical scaling, open the HTML on Windows at 100%, 125%, 150% and 200%. Move the editor between monitors while a building is selected. Check selection alignment, Fit, keyboard focus and touchpad zoom, then save, reopen and confirm the selected building's attributes. Repeat the recovery and interrupted-edit journey during a multi-hour session. Record browser version, display scale, candidate hash and any diagnostics before public distribution.
