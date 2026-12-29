#!/bin/bash
# Run in a Linux sandbox with a clean extracted Electron distribution, not a real user profile.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
runtime=$(realpath "$1")
pack=$(realpath "$2")
out=$(realpath -m "$3")
mkdir "$out"
html=$(node "$here/../../scripts/development/current-preview.cjs" filename)
cmp "$runtime/libffmpeg.so" "$pack/libffmpeg.so"
test -f "$runtime/resources/default_app.asar"
test ! -e "$runtime/resources/app.asar"
if [ ! -e "$runtime/resources/$html" ];then cp "$pack/resources/$html" "$runtime/resources/$html";fi
cmp "$runtime/resources/$html" "$pack/resources/$html"
function runElectronCase(){
  local task=$1 profile=$2
  mkdir -p "$out/$profile/config"
  XDG_CONFIG_HOME="$out/$profile/config" timeout 150 "$runtime/electron" --ozone-platform=headless --disable-gpu "$here/runtime.cjs" "$pack/resources/app.asar" "$out/$profile" "$task" >"$out/$task.log" 2>"$out/$task.stderr" || { tail -10 "$out/$task.stderr";exit 1; }
  grep "SUCCESS $task" "$out/$task.log"
}
runElectronCase first common
runElectronCase restore common
node "$here/roundtrip.cjs" "$pack/resources/$html" "$out/common" > "$out/standalone.log"
runElectronCase import common
runElectronCase edit movement
runElectronCase labelGuard labels
runElectronCase cleanRestart labels
runElectronCase camera travel
runElectronCase studio draft
runElectronCase native documents
runElectronCase compat upgrade
runElectronCase reopen upgrade
