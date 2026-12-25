# Run one direct-preview job in a clean checkout. The frozen reference is
# generated in the harness, outside the exported product build tree.
set -euo pipefail
suite=${1:?supply a suite}
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
out="$work/evidence"
src="$work/source"
mkdir -p "$out/A"
npm run pack:preview -- "$src"
(cd "$src" && npm run build:preview && npm run verify:preview)
product=artifacts/preview/MappoStudio-RW-15.html
app="$src/$product"
cp "$src/artifacts/preview/receipt.json" "$out/A/"
pin=$(node -e '
  const assert=require("node:assert/strict"), fs=require("node:fs");
  const expected=require("./tests/rw15/reference.json");
  const receipt=JSON.parse(fs.readFileSync(process.argv[1]));
  assert.equal(expected.milestone,"RW-15");
  assert.match(expected.sha256,/^[a-f0-9]{64}$/);
  assert.equal(fs.statSync(process.argv[2]).size,expected.bytes);
  for(const k of ["milestone","sha256","bytes"]) assert.equal(receipt[k],expected[k],k);
  console.log(expected.sha256);
' "$out/A/receipt.json" "$app")
printf '%s  %s\n' "$pin" "$app" | sha256sum -c -
case "$suite" in
  decor-firefox|decor-chromium)
    python3 -Bu tests/rw08/browser.py "${suite#decor-}" "$app" "$out/$suite"
    exit 0 ;;
  valleys-firefox|valleys-chromium)
    python3 -Bu tests/rw07/valleys.py "${suite#valleys-}" "$app" "$out/$suite"
    exit 0 ;;
  contours-firefox|contours-chromium)
    python3 -Bu tests/rw06/open.py "${suite#contours-}" "$app" "$out/$suite.json"
    python3 -Bu tests/rw06/loaded.py "${suite#contours-}" "$app" "$out/$suite"
    exit 0 ;;
  layers-firefox|layers-chromium)
    python3 -Bu tests/rw05/layers.py "${suite#layers-}" "$app" "$out/$suite"
    python3 -Bu tests/rw05/pan.py "${suite#layers-}" "$app" "$out/$suite/pan.json"
    exit 0 ;;
  startup-firefox|startup-chromium)
    flags=()
    if [[ "$suite" == startup-firefox ]]; then flags=(--blocked); fi
    python3 -Bu tests/rw04/startup.py "${suite#startup-}" "$app" "$out/$suite.json" "${flags[@]}"
    exit 0 ;;
  rivers-firefox|rivers-chromium)
    python3 -Bu tests/rw03/rivers.py "${suite#rivers-}" "$app" "$out/$suite.json"
    exit 0 ;;
  zoom-firefox|zoom-chromium)
    python3 -Bu tests/rw02/zoom.py "${suite#zoom-}" "$app" "$pin" "$out/$suite.json"
    exit 0 ;;
  isolation)
    node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
    node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
    node --expose-internals tests/rw06/geometry.cjs "$app" "$pin" "$out/A/geometry.json"
    python3 -B tests/rco08/isolation.py "$src" "$out/A"
    python3 -B tests/rco08/controls.py "$src" "$out/controls.json"
    npm run build:preview
    npm run verify:preview
    cmp "$app" "$product"
    cmp "$out/A/receipt.json" artifacts/preview/receipt.json
    exit 0 ;;
  builds)
    python3 -Bu tests/rco08/build_resources.py "$src" "$out/build-resources.json"
    python3 -Bu tests/rco08/build_resources.py "$src" "$out/build-resources.json" --verify
    exit 0 ;;
esac
npm run build:history
npm run verify:history
history=artifacts/rrs
reference="$history/MappoStudio-RRS-05.html"
old=f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a
case "$suite" in
  inventory)
    node --max-old-space-size=2304 --expose-internals tests/rco01/inventory/trace.mjs "$history" "$out/trace.json"
    python3 -B tests/rco01/inventory/join.py "$out/trace.json" "$out/inventory"
    cp "$out/inventory/inventory.json" "$out/"
    node --expose-internals tests/rco08/coverage.cjs "$reference" "$app" "$out" "$out/coverage.json" ;;
  maps)
    node --expose-internals --expose-gc tests/rco08/maps.cjs "$reference" "$app" "$pin" "$out/A" ;;
  input)
    node --expose-internals tests/rw13/water.cjs "$app" "$out/water.json" tests/rw13/node-baseline.json
    node --expose-internals tests/rw12/ground.cjs "$app"
    node --expose-internals tests/rw12/shadows.cjs "$app"
    node --expose-internals tests/rw08/preferences.cjs "$reference" "$app" "$out/A/preferences.json"
    node --expose-internals tests/rco03/compare.cjs "$reference" "$app" "$pin" "$out/A/elevation.json"
    node --expose-internals tests/rco05/shoreline.cjs "$app" "$pin"
    node --expose-internals tests/rco08/structure.cjs "$reference" "$app" "$pin" "$out/A/structure.json"
    node --expose-internals tests/rco07/picking.cjs "$reference" "$app" "$pin" "$out/A/picking.json"
    node --expose-internals tests/rco06/rv4.cjs "$history/MappoStudio-RDA-20.html" "$app" "$pin" "$out/A/rv4.json"
    node --expose-internals tests/rco06/zoom-key.cjs "$app" "$pin" "$out/A/zoom-key.json" ;;
  firefox|chromium)
    python3 -Bu tests/rco08/browser.py "$suite" "$reference" "$old" "$out/original.json"
    python3 -Bu tests/rco08/browser.py "$suite" "$app" "$pin" "$out/A/browser-$suite.json" --reference "$out/original.json" ;;
  artistic)
    python3 -Bu tests/rco08/browser-artistic.py "$reference" "$app" "$pin" "$out/artistic" ;;
  interaction)
    python3 -Bu tests/rco07/browser.py "$reference" "$app" "$pin" "$out/A/interaction.json" ;;
  redraw)
    python3 -Bu tests/rco07/redraw.py "$reference" "$app" "$pin" "$out/A/redraw.json" ;;
  *) echo "Unknown suite $suite" >&2; exit 2 ;;
esac
