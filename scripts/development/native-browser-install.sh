#!/usr/bin/env bash
# The npm lock pins Playwright. Verify the installed browser bytes independently
# before opening the offline artifact. Each job gets a new, private directory.
set -euo pipefail
: "${RUNNER_TEMP:?}" "${GITHUB_ENV:?}"
export PLAYWRIGHT_BROWSERS_PATH
PLAYWRIGHT_BROWSERS_PATH=$(mktemp -d "$RUNNER_TEMP/native-browsers.XXXXXXXX")
scripts/development/node_modules/.bin/playwright install --only-shell chromium firefox
cd "$PLAYWRIGHT_BROWSERS_PATH"
verify_payload() {
  local dir=$1 expected=$2 actual
  test -d "$dir" && test ! -L "$dir" || exit 1
  test -z "$(find "$dir" -type l -print -quit)"
  # Playwright writes host-dependent validation markers after extraction.
  actual=$(find "$dir" -type f ! -name DEPENDENCIES_VALIDATED ! -name INSTALLATION_COMPLETE -print0 |
    LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum)
  if [[ $actual != "$expected  -" ]]; then
    echo "Unexpected Playwright payload for $dir" >&2
    exit 1
  fi
  echo "Verified $dir"
}
verify_payload chromium_headless_shell-1194 fb496bf36fef3a30dbcf481f47685b851f6a636c7c751efd81bc81847a4ac11e
verify_payload firefox-1495 b613dbcee14f0ceed7a0f6ac3710912c4f365fc6d17482783e2962d190aa2d4a
verify_payload ffmpeg-1011 eef14684de544e7efe80ebb38a4c68adbd4a0b105659f942432632054974285c
printf 'PLAYWRIGHT_BROWSERS_PATH=%s\n' "$PLAYWRIGHT_BROWSERS_PATH" >> "$GITHUB_ENV"
