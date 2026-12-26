"""Offline interaction test for the isolated elevation preview and its historical reference."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect, TimeoutError as WaitTimeout

# Share the exact RCO-02 mount, worker and loaded-script observers.
common = runpy.run_path(str(Path(__file__).resolve().parents[1]/'rco02/browser.py'))
preset = common['PRESET']
require = common['require']


def fixture():
    stamp='2026-12-24T00:00:00.000Z'
    ns='a'*32
    polygon=[dict(x=x,y=y) for x,y in [(-40,-35),(20,-40),(50,-25),(45,25),(28,35),(-43,33),(-50,0)]]
    terrain=dict(id='e:'+ns+':1',kind='terrainBand',origin='authored',
                 geometry=dict(kind='area',z=0,polygons=[dict(outer=polygon,holes=[])]),
                 payload=dict(name='Upland',parentId=None,deltaMm=12000))
    world=dict(id='w:'+'b'*32,name='Copper hill',units='m',coordinateSystem='cartesian-xyz',
               allocation=dict(version=1,namespaces=[dict(namespace=ns,highWater=1)]),entities=[terrain],
               relations=[],policies=dict(locks=[],profile='adaptive-clearance',rules=[]))
    return dict(appVersion='0.4.0-dev',createdAt=stamp,savedAt=stamp,documentId='d:'+'d'*32,
                format='mappo-project',formatVersion=9,project=dict(schemaVersion=12,world=world),
                requiredDomains=['mappo.terrain/1'])


def exercise(page, report):
    ui = lambda key: page.locator('#nw-'+key)
    texture = page.locator('select[aria-label="Mountain texture"]')
    weather = page.locator('input[aria-label="Weathering"]')
    slope = page.locator('input[aria-label="Slope"]')
    pixels = report['pixels'] = {}

    def open_map(data):
        ui('open').set_input_files(dict(name='Hill.mappo.json',mimeType='application/json',buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text('Copper hill')

    def capture(label):
        print('Capture',label,flush=True)
        pixels[label] = ui('map').evaluate("""async c => {
          for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);
          const bytes = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          const digest = await crypto.subtle.digest('SHA-256',bytes);
          return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
        }""")

    def save():
        with page.expect_download() as event:
            ui('save').click()
        return event.value.path().read_bytes()

    ui('add').click()
    ui('add-building').click()
    for x,y in [(412,440),(160,660),(1240,340),(685,805)]:
        page.mouse.move(x,y)
        try:
            page.wait_for_function('() => workerTrace.previews > 0',timeout=2500)
            break
        except WaitTimeout:
            continue
    report['placement'] = page.evaluate('workerTrace')
    page.keyboard.press('Escape')

    initial = json.dumps(fixture()).encode()
    report['fixture'] = sha256(initial).hexdigest()
    open_map(initial)
    ui('view-display').click()
    visible = ui('display-elevation-bands')
    expect(visible).to_be_checked()
    capture('bands')
    visible.uncheck()
    capture('hidden')
    visible.check()
    capture('shown')
    require(pixels['bands'] == pixels['shown'] != pixels['hidden'], 'Elevation visibility failed')
    for mode in ('cartographic','elevation','relief'):
        ui('display-terrain').select_option(mode)
        capture(mode)
    require(len({pixels[k] for k in ('cartographic','elevation','relief')}) == 3, 'Terrain views')
    ui('display-close').click()
    ui('map').click()
    expect(texture).to_have_value('gold')
    expect(slope).to_have_value('100')
    capture('gold')
    for mode in ('highlands','sandstone'):
        texture.select_option(mode)
        expect(texture).to_have_value(mode)
        capture(mode)
    require(len({pixels[k] for k in ('gold','highlands','sandstone')}) == 3, 'Mountain textures')
    weather.fill('74')
    expect(weather).to_have_value('74')
    capture('weathered')
    slope.fill('35')
    expect(slope).to_have_value('35')
    expect(slope).to_have_attribute('aria-valuetext','Moderate · 35%')
    capture('slope')
    require(len({pixels[k] for k in ('sandstone','weathered','slope')}) == 3, 'Terrain changes')
    data = save()
    doc = json.loads(data)
    band = doc['project']['world']['entities'][0]
    require(band['payload']['slopePercent']==35, 'Saved slope')
    settings = doc['canvas']['objects']
    require(settings == [dict(targetId=band['id'],settings=dict(mountain=dict(texture='sandstone',weathering=74)))],
            'Saved mountain settings')
    report['saved'] = dict(slopePercent=35, texture='sandstone', weathering=74)
    # Prove the original document replaced the edit before opening the saved copy.
    open_map(initial)
    ui('map').click()
    expect(texture).to_have_value('gold')
    expect(slope).to_have_value('100')
    open_map(data)
    ui('map').click()
    expect(texture).to_have_value('sandstone')
    expect(weather).to_have_value('74')
    expect(slope).to_have_value('35')
    capture('reopened')
    require(pixels['slope']==pixels['reopened'], 'Reopened terrain differs')
    saved = json.loads(save())
    for name in ('project','canvas'):
        require(saved[name] == doc[name], 'Round trip changed '+name)
    report['roundTrip'] = sha256(json.dumps([saved['project'],saved['canvas']],sort_keys=True).encode()).hexdigest()
    page.keyboard.press('Escape')
    ui('generation-studio').click()
    page.locator('#earth-file').set_input_files(preset)
    page.locator('#earth-use:enabled').wait_for(timeout=210000)
    require(not page.locator('#studio-feedback').is_visible(), 'Studio warning')


def run(args, report):
    data = args.html.read_bytes()
    report.update(sha256=sha256(data).hexdigest(),bytes=len(data),browser=args.browser)
    require(report['sha256']==args.sha256,'Wrong candidate')
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>',data.decode(),re.I|re.S)
    require(len(scripts)==1,'Expected one inline script')
    expected = sha256(scripts[0].replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
    require(sha256(preset.read_bytes()).hexdigest()=='deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de',
            'Wildmere preset changed')
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        path = Path(folder).resolve()/'elevation.html'
        path.write_bytes(data)
        opts = dict(executable_path=os.getenv(args.browser.upper()))
        if args.browser=='chromium':
            opts.update(args=['--disable-gpu','--disable-dev-shm-usage'])
        browser = getattr(pw,args.browser).launch(**opts)
        report['version'] = browser.version
        context = browser.new_context(offline=True,service_workers='block',viewport=dict(width=1432,height=1000),
                                      device_scale_factor=1)
        errors = report['errors'] = []
        requests = report['externalRequests'] = []
        url = path.as_uri()
        context.on('request', lambda r: requests.append(r.url)
                   if r.url!=url and not r.url.startswith(('blob:','data:')) else None)
        page = context.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('websocket',lambda ws:requests.append(ws.url))
        page.set_default_timeout(30000)
        setup = dict(omitPlacement=False,landSeed=json.loads(preset.read_bytes())['seed'])
        page.add_init_script(script=common['OBSERVE_MOUNT']+'window.workerTest='+json.dumps(setup)+';\n'
                             +common['WORKER_OBSERVER'].read_text(encoding='utf8'))
        try:
            response = page.goto(url)
            if args.browser=='chromium':
                require(response.body()==data,'Wrong navigation bytes')
            require(page.evaluate(common['LOADED'])['scriptSha256']==expected,'Wrong loaded script')
            exercise(page,report)
            report.update(page.evaluate(common['LOADED']))
            require(report['scriptSha256']==expected,'Script changed')
            require(report['editorStarts']==1 and report['mounts']==[1]*4,'Editor mount count')
            trace = report['trace']
            require({w['name'] for w in trace['starts'] if w['blob']}=={'Mappo Placement','Mappo Generation Studio'}
                    and all(trace[k]>0 for k in ('previews','terrain','regional')),'Missing offline worker response')
            require(not trace['errors'] and not errors,'Browser error')
            require(not requests and page.url==url and len(context.pages)==1,'External activity')
            require(path.read_bytes()==data==args.html.read_bytes(),'Candidate bytes changed')
        finally:
            context.close()
            browser.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('browser',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('sha256')
    parser.add_argument('output',type=Path)
    args = parser.parse_args()
    if args.output.exists() or args.output.suffix!='.json':
        parser.error('Use a fresh JSON report path')
    report = dict(passed=False)
    try:
        run(args,report)
        report['passed'] = True
    finally:
        with args.output.open('x',encoding='utf8') as f:
            json.dump(report,f,indent=2)
            f.write('\n')
    print('PASS',args.browser,report['version'],'one offline mount, elevation views, texture, slope, reopen, two workers')
