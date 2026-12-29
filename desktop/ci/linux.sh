#!/usr/bin/env bash
# The workflow restores the sealed editor before installing build tools.
set -euo pipefail
archives=$(realpath "$1")
out=$(realpath -m "$2")
mkdir "$out"
node desktop/ci/dependencies.cjs
node desktop/packaging/identity.cjs
MAPPO_RUNTIME_PLATFORM=linux MAPPO_RUNTIME_ARCHIVES="$archives" \
  node --test --test-reporter=tap desktop/tests/{checks,files.test,identity.test}.cjs \
    desktop/packaging/runtime.test.cjs | tee "$out/unit.tap"
node desktop/packaging/package.cjs linux artifacts/preview "$archives" "$out"
pack="$out/MappoStudio-linux-x64"
archive=$(node desktop/packaging/runtime.cjs linux "$archives")
unzip -q "$archive" -d "$out/host"
node desktop/packaging/runtime.cjs linux "$archives" install-ffmpeg "$out/host"
cmp "$pack/libffmpeg.so" "$out/host/libffmpeg.so"
# Hosted Ubuntu restricts unprivileged user namespaces. Install only
# Electron's pinned setuid helper in these two disposable test runtimes.
if [[ ${RUNNER_ENVIRONMENT:-} == github-hosted && ${RUNNER_OS:-} == Linux ]]; then
  helper="$out/host/chrome-sandbox"
  printf '%s  %s\n' f16e2562837856845cfc8ebf4aa7f78b57fdadc6b69130509b1db87ce5d2f869 "$helper" | sha256sum --check
  cmp "$helper" "$pack/chrome-sandbox"
  trap 'rm -f -- "$pack/chrome-sandbox" "$out/host/chrome-sandbox"' EXIT
  for dir in "$pack" "$out/host"; do
    sudo -n install -o root -g root -m 4755 "$helper" "$dir/chrome-sandbox.verified"
    mv -f -- "$dir/chrome-sandbox.verified" "$dir/chrome-sandbox"
    test "$(stat -c '%u:%g:%a' "$dir/chrome-sandbox")" = 0:0:4755
  done
fi
python3 desktop/tests/boot.py "$pack/MappoStudio" | tee "$out/boot.log"
bash desktop/tests/smoke.sh "$out/host" "$pack" "$out/runs"
bash desktop/tests/guard.sh "$out/host" "$pack" "$out/runs"
node desktop/ci/evidence.cjs "$out"
