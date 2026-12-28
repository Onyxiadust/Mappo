#!/usr/bin/env bash
# The workflow restores the sealed editor before installing build tools.
set -euo pipefail
archives=$(realpath "$1")
out=$(realpath -m "$2")
mkdir "$out"
node desktop/ci/dependencies.cjs
node desktop/packaging/identity.cjs
node --test --test-reporter=tap desktop/tests/{checks,files.test,identity.test}.cjs | tee "$out/unit.tap"
node desktop/packaging/package.cjs linux artifacts/preview "$archives" "$out"
pack="$out/MappoStudio-linux-x64"
archive=$(node desktop/packaging/runtime.cjs linux "$archives")
unzip -q "$archive" -d "$out/host"
python3 desktop/tests/boot.py "$pack/MappoStudio" | tee "$out/boot.log"
bash desktop/tests/smoke.sh "$out/host" "$pack" "$out/runs"
bash desktop/tests/guard.sh "$out/host" "$pack" "$out/runs"
node desktop/ci/evidence.cjs "$out"
