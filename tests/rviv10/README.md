# RVIV-10 · Studio terrain reuse

Start with the [offline preview guide](../rco08/README.md). Compare the verified RVIV-09 and RVIV-10 HTML files. Use absolute paths for A and B, Node 24.24.0 with its bundled Acorn and Playwright 1.62.1. Set CHROMIUM to a separate Chromium executable if needed.

## Scope

Studio validates and converts regional presets before terrain generation. The terrain step receives World and Plateaus as format 17. The cache holds one detached set of bands and traced water in a Studio session. Its land key now uses the sorted fields of the validated dry recipe and excludes the title's value. Its water key uses the sorted fields of the validated water recipe. Seed locks remain outside the calculation. Actual seeds, dimensions, form, intensity, roughness, all water inputs and the four land and five water tuning values remain part of the comparison. A water hit still requires the same land. A dry preview drops the water entry.

Every draft is built with its current name and freshly allocated identity. Cloning isolates edits. The original survey, admission, handling of water budgets, separate worker draft ownership and teardown stay intact. No project or admission result is added to the geography entry.

## Focused checks

Run the scoring commands alone on a quiet host. Compare the four browser and build combinations, reversing build order for the second comparison. The browser timer starts on the file input change or control event. It ends when Use world is enabled and two animation callbacks have elapsed. The equivalent preset sequence alternates titles and field order for identical physical inputs. UI timing uses Elevation preview. The diagnostic and fallback checks separately use Relief.

```bash
set -eu
D=tests/rviv10
node --expose-internals "$D/terrain.cjs" "$A" "$B" score
for browser in firefox chromium;do
  for order in AB BA;do
    for i in 0 1;do
      side=${order:$i:1}
      node --expose-internals "$D/studio.cjs" "${!side}" "$side" "$browser" equivalent 10 "$order"
    done
  done
done
node --expose-internals "$D/terrain.cjs" "$A" "$B" controls
for browser in firefox chromium;do
  for side in A B;do
    node --expose-internals "$D/studio.cjs" "${!side}" "$side" "$browser" trace > "trace-$browser-$side"
    node --expose-internals "$D/studio.cjs" "${!side}" "$side" "$browser" fallback
  done
done
node --expose-internals "$D/terrain.cjs" "$A" "$B" replay trace-*
```

Trace records worker requests, stage messages and worker lifetimes during real controls, locked rerolls, seed changes, file replacement, close and reopen. Replay sends each captured terrain request to the corresponding emitted generator on both builds, with one fresh cache per worker. It checks retained object identities for hits and compares ordered geometry, channel data, summaries, survey, plan and serialized bytes under a controlled clock and identity stream. Fresh IDs are checked separately. Fallback denies the Studio worker and uses a controlled sequence of test IDs for same-browser RGBA comparisons.

Stop for stale water, incorrect links, byte differences under controlled identity, cross-session reuse, rejected valid input or a failed validation check. Use the evidence archive's incremental patch to return to the exact prior preview if needed.
