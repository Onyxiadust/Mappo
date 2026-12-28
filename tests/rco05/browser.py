"""Exercise one unmodified, trusted landscape editor from its offline file URL."""
import argparse
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import re
import runpy
from tempfile import TemporaryDirectory

from PIL import Image
from playwright.sync_api import sync_playwright, expect

TESTS = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(TESTS/'rco02/browser.py'))
require = common['require']
PRESET = TESTS/'rrs/browser/wildmere.json'
SOURCE = TESTS/'rrs/fixtures/Wayfarers-RDA-17.mappo.json'
DOMAINS = ('project','canvas','palette','scatter','artwork','matching','artworkUpdates','presetUpdates')
SNAPSHOT = tuple(k for k in DOMAINS if k not in ('palette','scatter'))
CAMERA = dict(x=107.5,y=61.75,zoom=31)
STUDIO = dict(groundCoverage=63,groundDetail=42,decorationDensity=81)
FRAME = """async c => {
  for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
  const ctx=c.getContext('2d');
  const {width,height}=c;
  const bytes=ctx.getImageData(0,0,width,height).data;
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  const rgba=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  return {width,height,rgba}
}"""

def fingerprint(value):
    return sha256(json.dumps(value,sort_keys=True,separators=(',',':')).encode()).hexdigest()

def content(doc,keys=DOMAINS):
    return {k:doc.get(k) for k in keys}

def seeded_content(doc):
    # This recipe issues a fresh world ID and one allocation namespace on
    # every generation. Keep all ordinal IDs and references, coordinates,
    # appearance, scatter and ordering for cross-build comparison. Save
    # and reopen checks always use the original, unmodified identifiers.
    world=doc['project']['world']
    namespace,=world['allocation']['namespaces']
    prefix=namespace['namespace']
    require(re.fullmatch('w:[0-9a-f]{32}',world['id']) and re.fullmatch('[0-9a-f]{32}',prefix),
            'Unexpected identity format')
    data=json.dumps(content(doc),sort_keys=True,separators=(',',':'))
    data=data.replace(world['id'],'w:<issued>').replace(prefix,'<namespace>')
    return sha256(data.encode()).hexdigest()

def exercise(page, report, captures, fixture_control=None):
    def ui(key):
        return page.locator('#nw-'+key)

    def settle():
        page.evaluate('''async () => {
            for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
        }''')
        require(not report['errors'],str(report['errors']))

    def replace():
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        settle()

    def open_map(data):
        name=json.loads(data)['project']['world']['name']
        ui('open').set_input_files(dict(name='Map.mappo.json',mimeType='application/json',buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        replace()
        expect(ui('map-name')).to_have_text(name,timeout=90000)
        print('Opened',name,flush=True)

    def save(label,expected=None):
        with page.expect_download() as dl:
            ui('save').click()
        data=dl.value.path().read_bytes()
        doc=json.loads(data)
        if expected:
            for k in DOMAINS:
                require(doc.get(k)==expected.get(k),label+' changed '+k)
        report['saves'][label]=fingerprint(content(doc))
        return data,doc

    def snapshot(label,doc):
        # Observe, mutate only a detached copy, and check the authoritative
        # view again. A read must not advance history or alter the project.
        payload=page.evaluate("""() => {
          const first=Mappo.world.getSnapshot();
          const before=JSON.stringify(first);
          try {first.canvas.groundCoverage=999;first.project.world.name='Detached'}catch{}
          const second=Mappo.world.getSnapshot();
          if(before!==JSON.stringify(second))throw Error('Snapshot altered the accepted world');
          return {snapshot:before,archive:Mappo.world.exportArchive()};
        }""")
        observed=json.loads(payload['snapshot'])
        require(content(observed,SNAPSHOT)==content(doc,SNAPSHOT),label+' snapshot')
        require(content(json.loads(payload['archive']))==content(doc),label+' archive')
        record=dict(revision=observed['revision'],accepted=fingerprint(content(observed,SNAPSHOT)),
                    archive=fingerprint(content(doc)))
        report['snapshots'][label]=record
        print('Snapshot',label,record['accepted'][:10],flush=True)
        return record

    def capture(label,canvas=None):
        if canvas is None:
            canvas=ui('map')
        frame=canvas.evaluate(FRAME)
        require(frame['width']>0 and frame['height']>0,'No frame '+label)
        report['frames'][label]=frame
        print('Frame',label,frame['rgba'][:10],flush=True)
        return frame

    def png(label,extent,width,height):
        # Read back the real download. Encoded bytes can vary across
        # platforms, so compare exact decoded RGBA to the native preview.
        if ui('png-open').is_visible():
            ui('png-open').click()
        else:
            ui('file').click()
            ui('file-png-open').click()
        preview=ui('png-preview')
        preview.wait_for(state='visible',timeout=120000)
        ui('png-extent').select_option(extent)
        ui('png-width').fill(str(width))
        ui('png-height').fill(str(height))
        expect(ui('png-save')).to_be_disabled()
        ui('png-render').click()
        preview.wait_for(state='visible',timeout=120000)
        frame=preview.evaluate(FRAME)
        with page.expect_download() as download:
            ui('png-save').click()
        file=download.value
        require(file.suggested_filename=='MappoStudio-'+extent+'.png','Unexpected file name')
        data=file.path().read_bytes()
        image=Image.open(BytesIO(data))
        require(image.format=='PNG' and image.size==(width,height),label+' dimensions')
        pixels=image.convert('RGBA')
        require(pixels.getextrema()[3]==(255,255) and pixels.getcolors(500) is None,
                label+' empty or transparent')
        require(frame==dict(width=width,height=height,rgba=sha256(pixels.tobytes()).hexdigest()),
                label+' PNG differs from native preview')
        if captures:
            with (captures/(label+'.png')).open('xb') as f:
                f.write(data)
        report['exports'][label]=dict(extent=extent,frame=frame,bytes=len(data),
                                     sha256=sha256(data).hexdigest(),status=ui('png-status').text_content())
        print('Export',label,frame['rgba'][:10],flush=True)
        ui('png-close').click()
        settle()
        return frame

    def set_range(node,value):
        node.fill(str(value))
        expect(node).to_have_value(str(value))
        settle()

    for group in ('saves','snapshots','frames','exports'):
        report[group]={}
    doc=json.loads(SOURCE.read_bytes())
    if fixture_control:
        doc=fixture_control(doc)
    doc['workspace']['view']['camera']=CAMERA
    start=json.dumps(doc,separators=(',',':')).encode()
    open_map(start)
    save('before',doc)
    baseline=snapshot('before',doc)
    capture('initial')
    ui('view-display').click()
    coverage=ui('display-coverage')
    detail=ui('display-verge')
    textures=ui('display-ground-detail')
    expect(coverage).to_have_value(str(doc['canvas']['groundCoverage']))
    expect(detail).to_have_value('100')
    expect(textures).to_be_checked()
    coverage.press('Home')
    empty=capture('zeroCoverage')
    coverage.press('End')
    full=capture('fullCoverage')
    require(full!=empty,'Coverage control has no effect')
    textures.uncheck()
    expect(coverage).to_be_disabled()
    require(capture('texturesOff')!=full,'Textures did not turn off')
    textures.check()
    expect(coverage).to_be_enabled()
    require(capture('texturesOn')==full,'Textures failed to return')
    detail.press('Home')
    require(capture('zeroDetail')!=full,'Detail control has no effect')
    detail.press('End')
    require(capture('fullDetail')==full,'Detail did not return')
    for mode in ('hybrid','physical','artistic'):
        control=ui('display-'+mode)
        control.click()
        expect(control).to_have_attribute('aria-pressed','true')
        require((capture(mode)==full)==(mode=='artistic'),'Display mode '+mode)
        require(coverage.is_disabled()==detail.is_disabled()==(mode=='physical'),'Availability '+mode)
    detail.press('ArrowLeft')
    coverage.press('ArrowLeft')
    ui('display-close').click()
    page.mouse.move(4,4)
    edited=capture('edited')
    doc['canvas'].update(groundCoverage=99,groundDetail=99)
    adjusted,current=save('edited',doc)
    accepted=snapshot('edited',doc)
    require(accepted['revision']>baseline['revision'],'Edits did not advance history')
    city=png('wayfarers-city','city',896,640)
    view=png('wayfarers-view','view',896,640)
    require(city!=view,'Extent switch produced the same image')
    require(accepted==snapshot('afterExports',doc),'Export changed the accepted view')
    open_map(start)
    save('reset',json.loads(start))
    open_map(adjusted)
    save('reopened',current)
    require(snapshot('reopened',doc)['accepted']==accepted['accepted'],'Adjusted reopen')
    require(capture('reopened')==edited,'Edited view changed after reload')
    require(png('wayfarers-reopened','view',896,640)==view,'Export changed after reload')
    print('PASS fixed scene snapshots, sliders and PNGs',flush=True)

    # Start with an accepted edited document. A preview alone must leave it intact.
    prior=snapshot('beforeStudio',doc)
    ui('generation-studio').click()
    page.locator('#earth-file').set_input_files(PRESET.resolve())
    use=page.locator('#earth-use:enabled')
    use.wait_for(timeout=240000)
    require(not page.locator('#studio-feedback').is_visible(),'Studio warning')
    page.locator('#earth-open-nature').click()
    density=page.locator('#earth-decoration-density')
    expect(density).to_have_value('70')
    earth=page.locator('#earth-map')
    initial=capture('studioBefore',earth)
    set_range(density,STUDIO['decorationDensity'])
    set_range(page.locator('#earth-verge'),STUDIO['groundDetail'])
    set_range(page.locator('#earth-coverage'),STUDIO['groundCoverage'])
    page.wait_for_timeout(350)
    changed=capture('studioAfter',earth)
    require(initial!=changed,'Studio controls did not repaint')
    require(prior==snapshot('previewOnly',doc),'Preview mutated editor')
    use.click()
    replace()
    expect(ui('map-name')).to_have_text('Wildmere',timeout=180000)
    generated,world=save('generated')
    canvas=world['canvas']
    require(all(canvas.get(k)==v for k,v in STUDIO.items()),'Studio controls not transferred')
    require(not canvas.get('landscapeEdited'),'Unedited landscape marked manual')
    kinds=Counter(r['kind'] for r in world['project']['world']['entities'])
    require(kinds['settlement']==3 and all(kinds[k] for k in ('building','parcel','waterBody')),str(kinds))
    witness=snapshot('generated',world)
    report['studio']=dict(settings={k:canvas[k] for k in STUDIO},kinds=dict(kinds),
                          world=world['project']['world']['id'],seeded=seeded_content(world))
    open_map(start)
    save('studioReset',json.loads(start))
    open_map(generated)
    save('studioReopened',world)
    require(snapshot('studioReopened',world)['accepted']==witness['accepted'],'Handoff reopen')
    ui('view-display').click()
    expect(coverage).to_have_value(str(STUDIO['groundCoverage']))
    expect(detail).to_have_value(str(STUDIO['groundDetail']))
    ui('display-close').click()
    print('PASS Studio preview isolation, Use world, accepted snapshot and reopen',flush=True)

    # The archived map centers a stump with explicit zero detail next to
    # a second stump that inherits the automatic amount.
    target=TESTS/'rrs/fixtures/Ground-Detail-RDA-13B.mappo.json'
    item=target.read_bytes()
    report['groundFixture']=sha256(item).hexdigest()
    require(report['groundFixture']=='b99356232bf21cf55fefeb8f56147cb5bf122c326c55f12c43188cf53f9af874',
            'Changed ground fixture')
    if fixture_control:
        item=json.dumps(fixture_control(json.loads(item)),separators=(",",":")).encode()
    open_map(item)
    if (TESTS/'rw06/reference.json').is_file():
        runpy.run_path(str(TESTS/'rw06/reference_view.py'))['reference_view'](page,report['sha256'])
    expected=json.loads(item)
    first,second=expected['canvas']['decorations']
    require(first['groundDetail']==0 and 'groundDetail' not in second,'Unexpected ground overrides')
    card=ui('yard-card')
    slider=card.locator('[aria-label="Item ground detail"]')
    inherit=card.locator('[data-map-detail]')
    def select_stump():
        box=ui('map').bounding_box()
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        expect(slider).to_be_visible()
    def record_item(label):
        card.locator('[data-action=close]').click()
        expect(card).to_be_hidden()
        page.mouse.move(4,4)
        frame=capture(label)
        save(label,expected)
        return frame
    select_stump()
    expect(slider).to_have_value('0')
    expect(slider).to_have_attribute('aria-valuetext','Off')
    off=record_item('itemOff')
    select_stump()
    set_range(slider,100)
    first['groundDetail']=100
    require(record_item('itemFull')!=off,'Item slider never changed pixels')
    select_stump()
    inherit.click()
    expect(inherit).to_be_hidden()
    expect(slider).to_have_attribute('aria-valuetext',re.compile('^Auto'))
    del first['groundDetail']
    record_item('itemAuto')
    print('PASS selected stump, explicit zero, full and automatic ground detail',flush=True)
    return world

def run(args, report):
    require(sha256(SOURCE.read_bytes()).hexdigest()=='05cb8133297073f032d5071d04242ce094667411bd16093c9f6f6ccdd2ccec14','Changed fixture')
    require(sha256(PRESET.read_bytes()).hexdigest()=='deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de','Changed preset')
    report.update(fixture=sha256(SOURCE.read_bytes()).hexdigest(),preset=sha256(PRESET.read_bytes()).hexdigest())
    if args.captures:
        args.captures.mkdir()
    data = args.html.read_bytes()
    report.update(sha256=sha256(data).hexdigest(),bytes=len(data),browser=args.browser)
    require(report['sha256']==args.sha256,'Wrong candidate')
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>',data.decode(),re.I|re.S)
    require(len(scripts)==1,'Expected one inline script')
    expected = sha256(scripts[0].replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        path = Path(folder).resolve()/'landscape.html'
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
        page.set_default_timeout(90000)
        setup = dict(omitPlacement=False,landSeed=json.loads(PRESET.read_bytes())["seed"])
        page.add_init_script(script=common['OBSERVE_MOUNT']+'window.workerTest='+json.dumps(setup)+';\n'
                             +common['WORKER_OBSERVER'].read_text(encoding='utf8'))
        try:
            response = page.goto(url)
            if args.browser=='chromium':
                require(response.body()==data,'Wrong navigation bytes')
            require(page.evaluate(common['LOADED'])['scriptSha256']==expected,'Wrong loaded script')
            exercise(page,report,args.captures)
            report.update(page.evaluate(common['LOADED']))
            require(report['scriptSha256']==expected,'Script changed')
            require(report['editorStarts']==1 and report['mounts']==[1]*4,'Editor mount count')
            trace = report['trace']
            require(trace['terrain']>0 and trace['regional']>0,'No live Studio worker responses')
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
    parser.add_argument('--captures',type=Path)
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
    print('PASS',args.browser,report['version'],'one offline mount, landscape controls, snapshots, PNG exports and Studio handoff')
