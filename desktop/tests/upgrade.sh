#!/bin/bash
# The earlier app has a different HTML pin and its own driver.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
oldTests=$(realpath "$1")
oldRuntime=$(realpath "$2")
oldPack=$(realpath "$3")
newRuntime=$(realpath "$4")
newPack=$(realpath "$5")
out=$(realpath -m "$6")
mkdir "$out";mkdir "$out/config"
runCheckpointCase(){
 local test=$1 host=$2 package=$3 mode=$4 html=$5
 cmp "$package/resources/$html" "$host/resources/$html"
 XDG_CONFIG_HOME="$out/config" timeout 150 "$host/electron" --ozone-platform=headless --disable-gpu "$test/runtime.cjs" "$package/resources/app.asar" "$out" "$mode" >"$out/upgrade-$mode.log" 2>"$out/upgrade-$mode.stderr"
 grep "SUCCESS $mode" "$out/upgrade-$mode.log"
}
runCheckpointCase "$oldTests" "$oldRuntime" "$oldPack" first MappoStudio-RL-17.html
html=$(node "$here/../../scripts/development/current-preview.cjs" filename)
runCheckpointCase "$here" "$newRuntime" "$newPack" restore "$html"
