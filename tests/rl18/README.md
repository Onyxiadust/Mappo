# RL-18 guide verification

The four Markdown files in `docs/releases/alpha-1` are the editable source. The standalone guide embeds the four thumbnails from the verified RL-17 editor. The renderer rejects a different editor. Review the release wording, evidence and template metadata before targeting a new build.

From the RL-17 source root with these documentation files added, use Python 3, Pandoc 3.1.11.1, Node and the project's Playwright browsers. Set CHROMIUM to the local executable if needed.

```bash
set -eu
editor=artifacts/preview/MappoStudio-RL-17.html
guide=../MappoStudio-Alpha-1-Guide.html
python3 tests/rl18/guide.py "$editor" "$guide"
for engine in firefox chromium; do
  node tests/rl18/guide.cjs "$editor" "$guide" "$engine"
done
```

The checks open the real editor and guide offline. They compare menu labels and initial monitoring and recovery settings, decode the images and follow links at three viewport sizes. They cover documentation only. The editor's failed-action replay checks are recorded separately in RL-17.
