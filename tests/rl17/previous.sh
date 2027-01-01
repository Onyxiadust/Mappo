#!/bin/bash
# Run the existing diagnostics cases with just the milestone and adjacent pin
# resolved for the current candidate. Keep the historical test unchanged.
set -eu
cd "$(dirname "$0")"
sed "s/'RL-16'/'RL-17'/g" ../rl16/diagnostics.cjs | node - ../../artifacts/preview/MappoStudio-RL-17.html "$1"
