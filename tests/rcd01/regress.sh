set -eu
app=../../artifacts/preview/MappoStudio-RCD-01.html
cd tests/rcd01
# Reuse frozen fixtures with the current preview pin from this directory.
node - "$app" small <../rs10/streets.cjs
node - "$app" <../rex10/expansion.cjs
