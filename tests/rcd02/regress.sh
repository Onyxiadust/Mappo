set -eu
cd tests/rcd02
app=../../artifacts/preview/MappoStudio-RCD-02.html
node - "$app" <../rcd01/character.cjs
node - "$app" <../rex10/expansion.cjs
