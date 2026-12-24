# RCO-07 · Editor interaction and redraw

RCO-07 adds the final four RV5 stages to the direct build. The private editor still starts once, offline, in one classic script. Use the maintained modules in src/consolidation/editor. Edit their named declarations, imports and interaction tests together. The editor profile has ten logical native owners, 35 source files and 60 declarations or initializers. It binds 47 of those inside nwMountPreview. The remaining thirteen are top-level declarations.

The restored RRS-05 command and native engine pins stay fixed. The preview compiler stages a fresh source tree and runs with read access to that tree alone. It applies no historical transformations. The protected rollback is checked outside the compiler. Standard builds omit the editor profile unless selected. A listener can share both a canvas and an event with another listener. A suffix such as #surveyCursor selects the intended callback by a free identifier. The compiler rejects missing and ambiguous declarations. Both the readout and the map hover handler remain active.

## Migration record

| History | Maintained owners within editor | Evidence |
| --- | --- | --- |
| RV5-05 including preceding combined work | render, redraw/present, picking/hover, controls, cards | Still art, feedback, edited linework, V controls and popups in browser.py and redraw.py |
| RV5-06 | picking/window, picking/hits, picking/press, picking/yard, labels | Exhaustive and indexed picks, roof and sign priority, overlap, canopy and handoff in picking.cjs |
| RV5-07 | selection, cards, picking/handles, controls/vertices | View-keyed indexes, actor permissions, tool state, undo and reopened edits in picking.cjs and browser.py |
| RV5-08 | redraw/bounds, redraw/damage, redraw/restore, labels, render/scene | Sign and grip bounds, clipped damage, full fallback and dismissal in redraw.py |

The latest declarations replace the provisional feedback and inspection paths only in this private profile. Prior profiles stay independently reproducible. No reverse patches or markup searches are used by the product build. The current yard chooser calls the same itemGroundDetail helper as the painter. The structural test checks that this single expression accounts for the entire difference in that declaration. It compares all 59 other bindings directly and checks the order and content of both pairs of canvas listeners. The existing indexed Studio handoff and final canopy geometry remain in the landscape and decoration profiles.

## Rebuild and test

Start in a clean source tree. Use Node 24.24.0, bundled Acorn 8.19.0, @napi-rs/canvas 0.1.100, Python 3.12 with assertions, Playwright 1.62.0, psutil and Pillow. The scripts execute trusted local code. Browser executables can be set via CHROMIUM and FIREFOX. Use a fresh output directory. Repeat the build commands on a second clean tree, including an extracted copy for a package handoff. Compare both HTML files and the private receipt byte for byte. The previous RCO profiles and native preview have separate commands in ../rco06/README.md.

```sh
set -eu
npm run build:rco07
npm run verify:rco07
npm run build:history
npm run verify:history
npm run test:rrs -- integrity
T=tests/rco07
E="$(mktemp -d)"
REF=artifacts/rrs/MappoStudio-RRS-05.html
RDA20=artifacts/rrs/MappoStudio-RDA-20.html
C=artifacts/consolidation-editor/MappoStudio-RCO-07-private.html
H=6b89ac9c3c79e1e705d96f3435d059370d88a0fd6c870eacb964d657991a8086
echo "$H  $C" | sha256sum -c -
cp "${C%/*}/receipt.json" "$E/"
node --expose-internals "$T/structure.cjs" "$REF" "$C" "$H" "$E/structure.json"
node --expose-internals "$T/picking.cjs" "$REF" "$C" "$H" "$E/picking.json"
node --expose-internals tests/rco06/rv4.cjs "$RDA20" "$C" "$H" "$E/rv4.json"
node --expose-internals tests/rco06/zoom-key.cjs "$C" "$H" "$E/zoom-key.json"
python3 -B "$T/controls.py" "$E/controls.json"
python3 -B "$T/rejection.py" "$REF" "$E"
python3 -Bu "$T/browser.py" "$REF" "$C" "$H" "$E/browser.json"
python3 -Bu "$T/redraw.py" "$REF" "$C" "$H" "$E/redraw.json"
```

For scope and assumptions see [picking](picking.md), [browser interactions](browser.md) and [redraw](redraw.md). The example checks test behavior. RCO-08 retains the complete integration matrix, instrumented build input audit, repeated latency and memory comparisons, CI and activation review. Restore the previous local source by reversing only RCO-07.patch on a copy and verifying the RCO-06A manifest before rebuilding. Keep the active preview on the verified restored command until delivery activation is separately authorized.
