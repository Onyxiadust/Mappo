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
app="$src/artifacts/preview/MappoStudio-RCO-08.html"
cp "$src/artifacts/preview/receipt.json" "$out/A/"
pin=c4ce3de48f1e5279bd4d27304b3944c320c74592e9f271e012eaca14b83ce09d
printf '%s  %s\n' "$pin" "$app" | sha256sum -c -
case "$suite" in
  isolation)
    python3 -B tests/rco08/isolation.py "$src" "$out/A"
    python3 -B tests/rco08/controls.py "$src" "$out/controls.json"
    npm run build:preview
    npm run verify:preview
    cmp "$app" artifacts/preview/MappoStudio-RCO-08.html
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
