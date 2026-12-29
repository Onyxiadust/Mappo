#!/bin/bash
set -eu
here=$(cd "$(dirname "$0")" && pwd)
runtime=$(realpath "$1")
pack=$(realpath "$2")
out=$(realpath -m "$3")
mkdir -p "$out/security/config"
html=$(node "$here/../../scripts/development/current-preview.cjs" filename)
cmp "$runtime/libffmpeg.so" "$pack/libffmpeg.so"
cmp "$runtime/resources/$html" "$pack/resources/$html"
XDG_CONFIG_HOME="$out/security/config" timeout 80 "$runtime/electron" --ozone-platform=headless --disable-gpu "$here/guard.cjs" "$pack/resources/app.asar" >"$out/guard.log" 2>"$out/guard.stderr" || { tail -14 "$out/guard.stderr";exit 1; }
grep 'SUCCESS guard' "$out/guard.log"
