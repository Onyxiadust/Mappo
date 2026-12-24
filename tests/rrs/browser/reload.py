"""Measure full-page refresh separately from opening a file in an active editor.
Run after the timed checks. Compare both editor versions at an identical camera.
"""
from pathlib import Path
import json
import os
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
from editor import CAMERA

ROOT = Path(__file__).resolve().parents[3]


def measure(page, version, tmp):
    app = ROOT / 'artifacts' / 'rrs' / ('MappoStudio-' + version + '.html')
    page.goto(app.as_uri())
    source = ROOT / 'tests/rrs/fixtures/Wayfarers-RDA-17.mappo.json'
    doc = json.loads(source.read_text())
    doc['workspace']['view']['camera'] = CAMERA
    doc['canvas'].update(groundDetail=99, groundCoverage=99)
    path = tmp / 'settings.mappo.json'
    path.write_text(json.dumps(doc))

    def ui(key):
        return page.locator('#nw-' + key)

    def load():
        ui('open').set_input_files(path)
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'])
        ui('view-display').click()
        for key in ['display-coverage', 'display-verge']:
            assert ui(key).input_value() == '99'
        ui('display-close').click()

    def capture():
        page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))))')
        return ui('map').evaluate("""e=>{
          const c=e.getContext('2d');
          const a=c.getImageData(Math.round(e.width/2-260),Math.round(e.height/2-330),520,660).data;
          let hash=0;for(let i=0;i<a.length;i++)hash=Math.imul(hash^a[i],16777619);
          const ref=window.firstPixels??=a;
          let changed=0,max=0,sum=0;
          for(let i=0;i<a.length;i+=4){
            let d=0;
            for(let k=0;k<4;k++)d=Math.max(d,Math.abs(a[i+k]-ref[i+k]));
            if(d)changed++;
            max=Math.max(d,max);sum+=d;
          }
          return {hash:hash>>>0,changed,max,mean:sum/(520*660)};
        }""")

    load()
    first = capture()
    ui('view-display').click()
    for key in ['display-coverage', 'display-verge']:
        ui(key).press('End')
    for key in ['display-verge', 'display-coverage']:
        ui(key).press('ArrowLeft')
    ui('display-close').click()
    warm = capture()
    with page.expect_download() as saved:
        ui('save').click()
    saved.value.save_as(tmp / 'saved.mappo.json')
    path = tmp / 'saved.mappo.json'
    data = json.loads(path.read_text())
    for key in ['project', 'scatter', 'palette', 'canvas']:
        assert data[key] == doc[key], key
    assert data['workspace']['view']['camera'] == CAMERA
    page.reload()
    load()
    reopened = capture()
    assert first == reopened, (first, reopened)
    result = dict(cold=first, adjusted=warm, reopened=reopened)
    print(version, json.dumps(result), flush=True)
    return result


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Enable Python assertions')
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                     args=['--disable-gpu', '--disable-dev-shm-usage'])
        observations = []
        for version in ['RDA-20', 'RRS-05']:
            page = browser.new_page(viewport={'width':1440,'height':900}, offline=True)
            page.set_default_timeout(120000)
            observations.append(measure(page, version, Path(folder)))
            page.close()
        browser.close()
        assert observations[0] == observations[1], observations
        print('PASS archived and restored Wayfarers rendering matched at each corresponding step')
