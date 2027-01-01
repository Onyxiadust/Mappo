"""Render the offline tester guide from the four release documents and verified sample crops."""
from pathlib import Path
from hashlib import sha256
from html import escape
import json, subprocess, sys

root = Path(__file__).resolve().parents[2]
docs = root / 'docs/releases/alpha-1'
editor, dest = map(Path, sys.argv[1:])
data = editor.read_bytes()
pin = json.loads((root / 'tests/rl17/reference.json').read_text())
if sha256(data).hexdigest() != pin['sha256']:
    raise SystemExit('Expected the verified RL-17 editor')
samples, _ = json.JSONDecoder().raw_decode(data.decode().split('function nwSampleWorlds(){',1)[1].split('return ',1)[1].lstrip())
assert len(samples) == 4
gallery = '<div class="gallery">'
for sample in samples:
    src = sample['thumbnail']
    assert src.startswith('data:image/webp;base64,')
    gallery += ('<figure><img width="690" height="299" alt="' + escape(sample['description']) +
                '" src="' + escape(src) + '"><figcaption>' + escape(sample['name']) + '</figcaption></figure>')
gallery += '</div>'
nav = body = ''
for i, key in enumerate(['release-notes','known-issues','compatibility','privacy'],1):
    source = (docs / (key.upper()+'.md')).read_text()
    title, content = source.split('\n',1)
    title = escape(title.removeprefix('# '))
    if i == 1:
        # The common masthead contains the edition and build information.
        content = content[content.index('> **Keep'):]
    markup = subprocess.check_output(['pandoc','-f','commonmark','-t','html5','--wrap=none',
                                     '--shift-heading-level-by=1'], input=content, text=True)
    if i == 1:
        assert markup.count('</ol>') == 1
        markup = markup.replace('</ol>', '</ol>'+gallery)
    if i == 4:
        markup = markup.replace('<h3>Report a rejected move', '<h3 id="report">Report a rejected move')
    number = f'<span aria-hidden="true">0{i}</span>'
    nav += f'<a href="#{key}">{number}{title}</a>'
    body += f'<section id="{key}"><h2>{number}{title}</h2>{markup}<a class="back" href="#top">Back to top ↑</a></section>'
page = (Path(__file__).with_name('layout.html')).read_text().replace('<!--nav-->',nav).replace('<!--sections-->',body)
dest.write_text(page)
print(dest.name, dest.stat().st_size, sha256(dest.read_bytes()).hexdigest())
