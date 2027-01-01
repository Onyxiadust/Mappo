# Run one direct-preview job in a clean checkout. The frozen reference is
# generated in the harness, outside the exported product build tree.
set -euo pipefail
suite=${1:?supply a suite}
[[ $# == 1 ]] || { echo "Expected one direct suite" >&2; exit 2; }
# Reject retired, malformed and unregistered selections before running a build.
node --input-type=module -e '
  import {directSuites} from "./scripts/development/preview-push-routing.mjs";
  if (!directSuites.includes(process.argv[1])) throw Error("Unknown direct preview suite");
' -- "$suite"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
out="$work/evidence"
src="$work/source"
mkdir -p "$out/A"
# GitHub passes authenticated job outputs alongside the downloaded files.
# Local invocations retain the independent source-only build and replay path.
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  bundle="$RUNNER_TEMP/verified-preview"
  node scripts/development/preview-evidence.mjs restore preview "$bundle"
  case "$suite" in
    isolation|builds) npm run pack:preview -- "$src" ;;
  esac
  mkdir -p "$src/artifacts/preview"
  cp "$bundle/"* "$src/artifacts/preview/"
else
  npm run pack:preview -- "$src"
  (cd "$src" && npm run build:preview && npm run verify:preview)
fi
product="artifacts/preview/$(node scripts/development/current-preview.cjs filename)"
app="$src/$product"
cp "$src/artifacts/preview/receipt.json" "$out/A/"
pin=$(node -e '
  const fs=require("node:fs"), path=require("node:path");
  const {currentPreview,verifyPreviewIdentity}=require("./scripts/development/current-preview.cjs");
  const preview=currentPreview();
  const receipt=JSON.parse(fs.readFileSync(process.argv[1]));
  verifyPreviewIdentity(path.basename(process.argv[2]),fs.readFileSync(process.argv[2]),receipt,preview);
  console.log(preview.reference.sha256);
' "$out/A/receipt.json" "$app")
printf '%s  %s\n' "$pin" "$app" | sha256sum -c -
case "$suite" in
  undo-accounting)
    node --test tests/rdg06/accounting.mjs
    node --expose-internals tests/rdg06/movement.mjs "$app" "$pin"
    node --expose-internals tests/rdg06/depth.mjs "$app" 1536 f
    exit 0 ;;
  undo-depth)
    for digit in 0 f; do
      node --expose-internals tests/rdg06/depth.mjs "$app" 2048 "$digit"
    done
    exit 0 ;;
  undo-chromium)
    node --expose-internals tests/rdg06/browser.cjs "$app" "$pin" "${suite#undo-}"
    exit 0 ;;
  scatter)
    node --expose-internals tests/rdg06b/scatter.cjs "$app" "$pin"
    exit 0 ;;
  scatter-chromium)
    node tests/rdg06b/browser.cjs "$app" "$pin" "${suite#scatter-}"
    exit 0 ;;
  props)
    node --expose-internals tests/rdg07/storage.cjs "$app" "$pin"
    node --expose-internals tests/rdg07/props.cjs "$app" "$pin"
    exit 0 ;;
  props-chromium)
    node --expose-internals tests/rdg07/browser.cjs "$app" "$pin" "${suite#props-}"
    exit 0 ;;
  history-dense|history-legacy)
    node --expose-internals tests/rdg08/depth.cjs "$app" "$pin" "${suite#history-}"
    exit 0 ;;
  history-mixed)
    node --test tests/rdg08/accounting.mjs
    node --expose-internals tests/rdg08/mixed.cjs "$app" "$pin"
    exit 0 ;;
  history-chromium)
    node --expose-internals tests/rdg08/browser.cjs "$app" "$pin" "${suite#history-}"
    exit 0 ;;
  rdg10-brush-wild|rdg10-brush-harvest)
    node --expose-internals tests/rdg10/brush.cjs "$app" "$pin" "${suite#rdg10-brush-}"
    exit 0 ;;
  rdg10-brush-chromium)
    node --expose-internals tests/rdg10/brush-browser.cjs "$app" "$pin" "${suite#rdg10-brush-}"
    exit 0 ;;
  rdg10-capacity)
    node --expose-internals tests/rdg10/capacity.cjs "$app" "$pin"
    exit 0 ;;
  rdg10-scenery)
    node --expose-internals tests/rdg10/survey.cjs "$app" "$pin"
    exit 0 ;;
  rdg10-crown)
    node --expose-internals tests/rdg10/crown.cjs "$app" "$pin"
    exit 0 ;;
  rdg11-crown)
    node --expose-internals tests/rdg11/crown.cjs "$app" "$pin"
    exit 0 ;;
  rw16-studio-chromium)
    node --test tests/rw16/recipe.test.mjs
    node --expose-internals tests/rw16/studio.cjs "$app" "$pin" "${suite#rw16-studio-}"
    exit 0 ;;
  rw17-capacity)
    node --test tests/rw17/guard.test.mjs
    node --expose-internals tests/rw17/name.cjs "$app" "$pin"
    node --expose-internals tests/rw17/capacity.cjs "$app" "$pin"
    exit 0 ;;
  rw17-save-chromium)
    node --expose-internals tests/rw17/browser.cjs "$app" "$pin" "${suite#rw17-save-}"
    node --expose-internals tests/rw17/studio.cjs "$app" "$pin" "${suite#rw17-save-}"
    exit 0 ;;
  rst14c-browser-chromium)
    engine=${suite#rst14c-browser-}
    node tests/rst14c/studio.cjs "$engine" "$app"
    node tests/rst14c/diagnostics.cjs "$app" "$engine"
    node tests/rsc01/browser.cjs "$engine" "$app" --current
    exit 0 ;;
  batch16-bounds)
    node --expose-internals tests/batch16/world.cjs "$app" "$pin"
    exit 0 ;;
  batch16-export-chromium)
    node --expose-internals tests/batch16/browser.cjs "$app" "$pin" "${suite#batch16-export-}"
    exit 0 ;;
  batch15-placement)
    node --expose-internals tests/batch15/world.cjs "$app" "$pin"
    exit 0 ;;
  batch15-cards-chromium)
    node --expose-internals tests/batch15/browser.cjs "$app" "$pin" "${suite#batch15-cards-}"
    exit 0 ;;
  batch14-routing)
    node --expose-internals tests/batch14/world.cjs "$app" "$pin"
    exit 0 ;;
  batch14-controls-chromium)
    node --expose-internals tests/batch14/browser.cjs "$app" "$pin" "${suite#batch14-controls-}"
    exit 0 ;;
  batch13-appearance)
    node --expose-internals tests/batch13/world.cjs "$app" "$pin"
    exit 0 ;;
  batch13-themes-chromium)
    node --expose-internals tests/batch13/browser.cjs "$app" "$pin" "${suite#batch13-themes-}"
    exit 0 ;;
  batch12-history)
    node --expose-internals tests/batch12/world.cjs "$app" "$pin"
    exit 0 ;;
  batch12-images-chromium)
    node --expose-internals tests/batch12/browser.cjs "$app" "$pin" "${suite#batch12-images-}"
    exit 0 ;;
  batch11-survey)
    node --expose-internals tests/batch11/world.cjs "$app" "$pin"
    exit 0 ;;
  batch11-terrain-chromium)
    node --expose-internals tests/batch11/browser.cjs "$app" "$pin" "${suite#batch11-terrain-}"
    exit 0 ;;
  batch10-sites)
    node --expose-internals tests/batch10/world.cjs "$app" "$pin"
    exit 0 ;;
  batch10-roads-chromium)
    node --expose-internals tests/batch10/browser.cjs "$app" "$pin" "${suite#batch10-roads-}"
    exit 0 ;;
  batch09-trees)
    node --expose-internals tests/batch09/world.cjs "$app" "$pin"
    exit 0 ;;
  batch09-grove-chromium)
    node --expose-internals tests/batch09/browser.cjs "$app" "$pin" "${suite#batch09-grove-}"
    exit 0 ;;
  batch08-census|batch08-markers|batch08-water)
    node --expose-internals tests/batch08/world.cjs "$app" "$pin" "${suite#batch08-}"
    exit 0 ;;
  batch08-studio-chromium)
    node --expose-internals tests/batch08/browser.cjs "$app" "$pin" "${suite#batch08-studio-}"
    exit 0 ;;
  batch07-small|batch07-1024|batch07-2048)
    node --expose-internals tests/batch07/crown.cjs "$app" "$pin" "${suite#batch07-}"
    exit 0 ;;
  batch07-packs-chromium)
    node --expose-internals tests/batch07/browser.cjs "$app" "$pin" "${suite#batch07-packs-}"
    exit 0 ;;
  batch06-transport)
    node --expose-internals tests/batch06/transport.cjs "$app" "$pin"
    exit 0 ;;
  batch06-yards-chromium)
    node --expose-internals tests/batch06/browser.cjs "$app" "$pin" "${suite#batch06-yards-}"
    exit 0 ;;
  batch05-towns)
    node --expose-internals tests/batch05/ownership.cjs "$app" "$pin"
    node --expose-internals tests/batch05/bounds.cjs "$app" "$pin" towns
    exit 0 ;;
  batch05-lake)
    node --expose-internals tests/batch05/bounds.cjs "$app" "$pin" lake
    exit 0 ;;
  batch05-geometry-chromium)
    node --expose-internals tests/batch05/browser.cjs "$app" "$pin" "${suite#batch05-geometry-}"
    exit 0 ;;
  batch04-water|batch04-sequence|batch04-plateaus)
    node --expose-internals tests/batch04/world.cjs "$app" "$pin" "${suite#batch04-}"
    exit 0 ;;
  batch04-studio-chromium)
    node --expose-internals tests/batch04/browser.cjs "$app" "$pin" "${suite#batch04-studio-}"
    exit 0 ;;
  batch03-history)
    node --expose-internals tests/batch03/history.cjs "$app" "$pin"
    node --expose-internals tests/batch03/groves.cjs "$app" "$pin"
    exit 0 ;;
  batch03-groves-chromium)
    node --expose-internals tests/batch03/browser.cjs "$app" "$pin" "${suite#batch03-groves-}"
    node --expose-internals tests/batch03/birch.cjs "$app" "$pin" "${suite#batch03-groves-}"
    exit 0 ;;
  decor-chromium)
    python3 -Bu tests/rw08/browser.py "${suite#decor-}" "$app" "$out/$suite"
    python3 -Bu tests/rco04/tiles.py "$app" "$pin" "$out/$suite/browser.json" "$out/$suite/tiles.json"
    exit 0 ;;
  valleys-chromium)
    python3 -Bu tests/rw07/valleys.py "${suite#valleys-}" "$app" "$out/$suite"
    exit 0 ;;
  contours-chromium)
    python3 -Bu tests/rw06/open.py "${suite#contours-}" "$app" "$out/$suite.json"
    python3 -Bu tests/rw06/loaded.py "${suite#contours-}" "$app" "$out/$suite"
    exit 0 ;;
  layers-chromium)
    python3 -Bu tests/rw05/layers.py "${suite#layers-}" "$app" "$out/$suite"
    python3 -Bu tests/rw05/pan.py "${suite#layers-}" "$app" "$out/$suite/pan.json"
    exit 0 ;;
  startup-chromium)
    python3 -Bu tests/rw04/startup.py chromium "$app" "$out/$suite-worker.json"
    python3 -Bu tests/rw04/startup.py chromium "$app" "$out/$suite-idle.json" --blocked
    python3 -B tests/rw04/evidence.py "$app" "$pin" "$out/$suite-worker.json" "$out/$suite-idle.json"
    exit 0 ;;
  rivers-chromium)
    python3 -Bu tests/rw03/rivers.py "${suite#rivers-}" "$app" "$out/$suite.json"
    exit 0 ;;
  zoom-chromium)
    python3 -Bu tests/rw09/first-motion.py chromium "$app" "$out/first-motion.json"
    python3 -Bu tests/rw10/settle.py chromium "$app" "$out/settle.json" --current
    python3 -Bu tests/rw11/priority.py "$app" "$out/priority.json" --current
    python3 -Bu tests/rw12/artwork.py chromium "$app" "$out/artwork.json" --current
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
  chromium)
    python3 -Bu tests/rco08/browser.py "$suite" "$app" "$pin" "$out/A/browser-$suite.json" --behavior
    python3 -B tests/rdg05/behavior_controls.py "$out/A/browser-$suite.json"
    exit 0 ;;
  artistic)
    python3 -Bu tests/rco08/browser-artistic.py "$app" "$pin" "$out/artistic" --behavior
    python3 -B tests/rdg05/behavior_controls.py "$out/artistic/candidate.json"
    exit 0 ;;
  interaction)
    python3 -Bu tests/rco07/browser.py "$app" "$pin" "$out/A/interaction.json" --behavior
    exit 0 ;;
  redraw)
    python3 -Bu tests/rco07/redraw.py "$app" "$pin" "$out/A/redraw.json" --behavior
    exit 0 ;;
  inventory|maps|input) ;;
  *) echo "Unknown suite $suite" >&2; exit 2 ;;
esac
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  MAPPO_PRODUCER_ATTEMPT="$MAPPO_HISTORY_ATTEMPT" MAPPO_ARTIFACT_DIGEST="$MAPPO_HISTORY_DIGEST" \
    node scripts/development/preview-evidence.mjs restore history "$RUNNER_TEMP/verified-history"
else
  npm run build:history
  npm run verify:history
fi
history=artifacts/rrs
reference="$history/MappoStudio-RRS-05.html"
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
  *) echo "Unknown suite $suite" >&2; exit 2 ;;
esac
