# RCO-03 · Elevation source build

This is a local development checkpoint. Keep using RRS-05 for normal editing. The private HTML omits later decoration, rendering and interaction work. Never use it as a general save editor.

## Source ownership

The migration used the maintained native source and the changes recorded by REL-16E. No delivered application served as a source input. The 287 historical sections have 45 native owners. The section ledger in ownership.json connects each to one or more of the 72 new modules and records which local revisions later changed. A revision marked superseded can still contribute behavior. The structural check accounts for the original order separately.

- Start with terrain preparation, surface sampling and the render modules. The camera, paint order, sample keys, limits and rounding are retained. High Pass is a separate data constant.
- Persistence owns terrain and landing payloads, slope commands and the mountain appearance schema. Validation, editing and transactions have separate owners. Road fitting, switchbacks, bridge bearings, river refits, terrain occupancy and settlement generation use the same underlying native graph.
- The profile selects named source declarations, including five nested declarations in the original town and host factories. It does not fork either factory or copy the engine. Its 221 declarations and initializers occupy their native lexical positions. The native compiler still owns the ordinary preview. The historical command still owns RRS-05.
- These are static build-time modules for a single classic script. The linker resolves named sibling imports and two virtual namespaces. `mappo:native` supplies shared declarations, including private helpers of the qualified native scope. `mappo:context` binds the enclosing factory's live lexical variables, including review state. The modules rely on this linker and cannot run independently in a browser's ES module loader. Bindings are checked before assembly. The existing directed cycles keep their original declaration and initialization order.
- An ordinary function edit belongs in its owner module. Changing the selection of declarations is a contract change. Review the profile, the five lexical paths and the initialization order independently before changing any profile checks. Never change an engine pin to make a preview compile.

The parent verifies the 57 protected engine files and pre-F rollback, then stages only sources, the two manifests and tooling. The compiler runs in a read-only Node permission boundary. It cannot read a generated editor, a previous intermediate, the elevation patch or its builder. The isolated build tests remove all historical builders. The history comparison below runs separately after compilation.

## Reproduce locally

Use the same Linux and Node 24.24.0 configuration as RCO-02. Node supplies Acorn 8.19.0 and acorn-walk through the explicit compiler flag. Use Git, Python 3.12 with assertions enabled, @napi-rs/canvas 0.1.100 and Playwright 1.62.0 with Firefox and Chromium. Preserve LF line endings. See [pilot setup](../rco02/README.md) and [test dependencies](../rco01/README.md). Run from the project root or extracted Source folder. The tests execute trusted local project code.

```sh
set -eu
E=../elevation-replay
mkdir "$E"
T=tests/rco03
P=artifacts/consolidation-elevation
C="$P/MappoStudio-RCO-03-private.html"
H=f371ca4bf6fe041883f80ee18fc2fca3108ca56d84abe64576a72974d86ce40b
L=89151978a8c54f15734175351d4c6f825a3a07023070f7383b3aaaabbfca74d4
R=artifacts/rrs/MappoStudio-RRS-05.html
npm run build:rco03
npm run verify:rco03
echo "$H  $C" | sha256sum -c -
cp "$P/receipt.json" "$E/"
npm run build:rco
npm run verify:rco
node scripts/development/native-playable.mjs
node scripts/development/native-playable.mjs --verify
npm run build:history
npm run verify:history
npm run test:rrs -- integrity
node --input-type=module -e "import {html} from './scripts/development/rda12b/elevation.mjs'; process.stdout.write(html)" > "$E/rel16e.html"
echo "$L  $E/rel16e.html" | sha256sum -c -
node --expose-internals "$T/structure.cjs" "$E/rel16e.html" "$C" "$H" "$E/direct-structure.json"
node --expose-internals "$T/ownership.cjs" "$R" "$P/receipt.json" "$E/ownership.json"
node --expose-internals "$T/compare.cjs" "$R" "$C" "$H" "$E/paired.json" "$E/frames.json"
python3 -Bu "$T/controls.py" "$E/controls.json"
for b in firefox chromium
do
  python3 -Bu "$T/browser.py" "$b" "$E/rel16e.html" "$L" "$E/history-$b.json"
  python3 -Bu "$T/browser.py" "$b" "$C" "$H" "$E/direct-$b.json"
done
```

Use fresh output paths. The browser script accepts the same executable overrides as RCO-02. Repeat the build and verification commands in a fresh independent copy at ../Source-B, including the historical outputs. Then run the following checks from the first tree.

```sh
cmp "$C" "../Source-B/$C"
cmp "$P/receipt.json" "../Source-B/$P/receipt.json"
node tests/rco01/freeze.cjs artifacts/rrs ../Source-B/artifacts/rrs "$E/frozen.json"
python3 -B "$T/check_evidence.py" "$E"
```

To check the supplied evidence directly, run `python3 -B tests/rco03/check_evidence.py ../Evidence` from Source. This checks archived evidence against the current sources. Replaying the commands above also executes the software.

## What the comparisons establish

The archived elevation stage supplies the complete visual comparison at the same development point. The structural test checks all 2,320 statements and initializers in order, ignoring source positions and formatting, resolving the High Pass literal in memory. It checks the HTML shell separately. The browser runs use the exact standalone files and require a single mount, one script, no external activity, real Placement and Studio responses, matching views, and matching saved project and appearance.

RRS-05 supplies the final behavior reference. The in-memory adapter exposes the same internal operations in both builds. The tests cover read-only preparation and rendering, 18 views across three textures and three weathering levels, hillside road profiles, slope commands, automatic and manual junctions, road reconstruction, bridge approaches in both directions, transaction proofs, refusal diagnostics, history, cross-reading and reopening. No full-map or performance qualification is claimed.

## Open downstream difference

An additional run of browser.py against RRS-05 itself found a Chromium-only difference between slope editing and immediate reopening. The saved project and appearance agree. The full interaction sequence passes at RV4-07H and first fails at RV4-07I, when viewport padding is used with manual height labels. A shorter diagnostic without the placement preview first differs at RV4-07J. The RRS-05 image changes 25 of 1,313,144 pixels by at most one channel level. Two fresh Chromium processes reopened the same saved bytes identically. The same test passes on the elevation source build and REL-16E. Preserve the original exact comparison when moving the later renderer in RCO-06. A clean elevation checkpoint does not waive that check for cutover.
