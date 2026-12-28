"""Run RCO-08 functional checks on a verified, unmodified offline editor."""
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

HERE = Path(__file__).resolve().parent
TESTS = HERE.parent
COMMON = runpy.run_path(str(TESTS/'rco02/browser.py'))
LAND = runpy.run_path(str(TESTS/'rco05/browser.py'))
CHECK = runpy.run_path(str(TESTS/'rco05/browser_compare.py'))
CAMERA = runpy.run_path(str(TESTS/'rco06/live.py'))
REFERENCE = CAMERA['REFERENCE']
FRAME = LAND['FRAME']
require = COMMON['require']
FIXTURES = {
    'Westmarch-RV5-06': ('6eafa0929da5e766c8ed3b8e71acec71df2b83d5d3662cb745df8466570506ed',
                         (-575,540,5),894),
    'Highland-Crown-RDA-18': ('f4ad581561ec1f51b8ccf5b2449d3f4425e0107b13d9a090f7d6a4e9392b26e7',
                              (285,214,5),31)
}


def shared_landscape(document):
    # RRS-05 draws forest recipes as scatter. RW-15 consumes them as
    # independent decorations. Keep the camera and texture controls on
    # identical terrain, including all non-plant scatter and palette paint.
    doc = json.loads(json.dumps(document))
    scatter = doc['scatter']
    keep = []
    removed = 0
    for source in scatter['sources']:
        variants = source['variants']
        rest = [v for v in variants if v['appearance'].get('key') not in ('oak','pine','shrub')]
        removed += len(variants)-len(rest)
        if rest:
            if len(rest)!=len(variants):
                weight = lambda items: sum(v['weight'] for v in items)
                source['density'] *= weight(rest)/weight(variants)
                source['variants'] = rest
            keep.append(source)
    require(removed,'Missing forest control')
    if keep:
        scatter['sources'] = keep
    else:
        del doc['scatter']
        doc['requiredDomains'].remove('mappo.canvas-scatter/1')
    return doc


def studio_handoff(world,historical):
    # Compare all non-plant records to the original handoff, including
    # remaining rock scatter. The live save and reopen still use every row.
    if historical:
        return shared_landscape(world)
    control = json.loads(json.dumps(world))
    rows = control['canvas'].pop('decorations')
    require(len(rows)==5811 and len({(r['x'],r['y']) for r in rows})==len(rows),
            'Missing companions or duplicate plants')
    require(Counter(r['kind'] for r in rows)==dict(oak=2079,spruce=717,shrub=3015),
            'Changed Wildmere planting')
    require(all(r['kind'] in ('oak','shrub') and r['scale']>0 and r['size']>0
                for r in rows[2883:]),'Invalid companion')
    require(all(r['scale']>0 and r['size']>0 for r in rows),'Invalid planting')
    return control


def script_digest(data):
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>',data.decode(),re.I|re.S)
    require(len(scripts)==1,'Expected one inline script')
    return sha256(scripts[0].replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()


def visit(browser,engine,path,digest,exercise,init=''):
    data = path.read_bytes()
    require(sha256(data).hexdigest()==digest,'Unexpected editor bytes')
    expected = script_digest(data)
    row = dict(sha256=digest,errors=[],externalRequests=[],browser=engine,version=browser.version)
    with TemporaryDirectory() as folder:
        local = Path(folder).resolve()/'editor.html'
        local.write_bytes(data)
        url = local.as_uri()
        context = browser.new_context(offline=True,service_workers='block',
                                      viewport=CAMERA['VIEWPORT'],device_scale_factor=1)
        try:
            context.on('request',lambda r:row['externalRequests'].append(r.url)
                       if r.url!=url and not r.url.startswith(('blob:','data:')) else None)
            page = context.new_page()
            page.on('pageerror',lambda e:row['errors'].append(str(e)))
            page.on('websocket',lambda ws:row['externalRequests'].append(ws.url))
            page.set_default_timeout(150000)
            page.add_init_script(script=COMMON['OBSERVE_MOUNT']+init)
            response = page.goto(url)
            if engine=='chromium':
                require(response.body()==data,'Wrong navigation bytes')
            require(page.evaluate(COMMON['LOADED'])['scriptSha256']==expected,'Wrong loaded script')
            page.locator('#nw-startup').wait_for(state='detached')
            exercise(page,row)
            row.update(page.evaluate(COMMON['LOADED']))
            require(row['scriptSha256']==expected and row['editorStarts']==1 and row['mounts']==[1]*4,
                    'Script or mount changed')
            require(not row['errors'] and not row['externalRequests'] and not (row.get('trace') or {}).get('errors')
                    and page.url==url and len(context.pages)==1,'Unexpected errors or activity')
            require(local.read_bytes()==data==path.read_bytes(),'Editor changed during test')
            row['passed'] = True
            return row
        finally:
            context.close()


def export_view(page):
    ui = lambda key:page.locator('#nw-'+key)
    ui('file').click()
    ui('file-png-open').click()
    preview = ui('png-preview')
    preview.wait_for(state='visible')
    ui('png-extent').select_option('view')
    ui('png-width').fill('896')
    ui('png-height').fill('640')
    expect(ui('png-save')).to_be_disabled()
    ui('png-render').click()
    preview.wait_for(state='visible')
    frame = preview.evaluate(FRAME)
    with page.expect_download() as download:
        ui('png-save').click()
    data = download.value.path().read_bytes()
    image = Image.open(BytesIO(data))
    require(image.format=='PNG' and image.size==(896,640),'Wrong PNG size')
    rgba = image.convert('RGBA')
    require(rgba.getextrema()[3]==(255,255) and rgba.getcolors(500) is None,'Empty PNG')
    require(frame==dict(width=896,height=640,rgba=sha256(rgba.tobytes()).hexdigest()),
            'Decoded PNG differs from the displayed export')
    ui('png-close').click()
    return frame


def worlds(page,row,behavior=False):
    ui = lambda key:page.locator('#nw-'+key)
    def observe(doc):
        camera = dict(zip(('x','y','zoom'),pose))
        doc['workspace'] = dict(schemaVersion=2,view=dict(camera=camera,fitOnLoad=False))
        page.mouse.move(4,4)
        ui('open').set_input_files(dict(name='Map.mappo.json',mimeType='application/json',
                                       buffer=json.dumps(doc,separators=(',',':')).encode()))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'],timeout=150000)
        before = page.evaluate('Mappo.world.getSnapshot()')
        kinds = Counter(e['kind'] for e in before['project']['world']['entities'])
        require(kinds['building']==count and kinds['terrainBand']==26,'Wrong scene counts')
        require(before['project']==doc['project'],'Unexpected accepted world')
        if not behavior and (TESTS/'rw06/reference.json').is_file():
            runpy.run_path(str(TESTS/'rw06/reference_view.py'))['reference_view'](page,row['sha256'])
        settled = ui('map').evaluate(FRAME)
        print(key,'settled',settled['rgba'][:12],flush=True)
        png = export_view(page)
        print(key,'PNG',png['rgba'][:12],flush=True)
        require(page.evaluate('Mappo.world.getSnapshot()')==before,'Export changed accepted world')
        with page.expect_download() as download:
            ui('save').click()
        saved = json.loads(download.value.path().read_bytes())
        require(saved['workspace']==doc['workspace'] and saved['project']==doc['project'],'Save drift')
        saved_time = saved.pop('savedAt',None)
        result = dict(fixture=digest,pose=camera,kinds=dict(kinds),frame=settled,png=png,
                      snapshot=LAND['fingerprint'](before),save=LAND['fingerprint'](saved))
        return result,saved,saved_time

    cases = row['worlds'] = {}
    controls = {}
    for key,(digest,pose,count) in FIXTURES.items():
        data = (TESTS/'rrs/fixtures'/(key+'.mappo.json')).read_bytes()
        require(sha256(data).hexdigest()==digest,'Fixture drift at '+key)
        cases[key],controls[key],_ = observe(shared_landscape(json.loads(data)))
    if row['sha256']!=REFERENCE:
        # Also exercise the original archives, preserving their full planted
        # views and exports across save and reload in the candidate.
        for key,(digest,pose,count) in FIXTURES.items():
            original = json.loads((TESTS/'rrs/fixtures'/(key+'.mappo.json')).read_bytes())
            planted,saved,stamp = observe(original)
            repeat,reopened,_ = observe(dict(saved,savedAt=stamp))
            require(saved==reopened and all(planted[k]==repeat[k] for k in ('frame','png')),
                    'Planted world changed on reload at '+key)
            plants = saved['canvas'].pop('decorations')
            require(plants and all(r['kind'] in ('oak','spruce','shrub') for r in plants)
                    and len({(r['x'],r['y']) for r in plants})==len(plants)
                    and saved==controls[key],'Unexpected conversion at '+key)
            row.setdefault('planted',{})[key] = dict(planted,count=len(plants))


def launch(pw,engine):
    opts = dict(executable_path=os.getenv(engine.upper()))
    if engine=='chromium':
        opts.update(args=['--disable-gpu','--disable-dev-shm-usage'])
    return getattr(pw,engine).launch(**opts)


def workers(browser,engine,path,digest,behavior=False):
    report = {}
    observer = (TESTS/'rco06/live-worker.js').read_text()
    for blocked in (False,True):
        exercise = lambda page,row: CAMERA['exercise'](
            page,row,blocked,fixture_control=shared_landscape,historical_view=not behavior)
        init = 'window.denyGround='+json.dumps(blocked)+';\n'+observer
        report['blocked' if blocked else 'live'] = visit(browser,engine,path,digest,exercise,init)
    if engine=='firefox':
        require(report['live']['trace']['layers']>0,'Missing live transform layer')
    for field in ('camera','frames'):
        for label,value in report['blocked'][field].items():
            require(value==report['live'][field][label],'Worker fallback differs at '+label)
    return report


def camera_control(page,row):
    # Compare warm navigation with the same scene opened in an independent
    # editor. Use a real drag so sub-pixel camera offsets survive unchanged.
    ui = lambda key:page.locator('#nw-'+key)
    _,doc = CAMERA['fixture'](CAMERA['TRAILS'])
    data = json.dumps(shared_landscape(doc),separators=(',',':')).encode()
    def open_map():
        ui('open').set_input_files(dict(name='Map.mappo.json',mimeType='application/json',buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'],timeout=90000)
    frames = row['frames'] = {}
    def capture(label):
        page.mouse.move(4,4)
        page.wait_for_timeout(500)
        page.wait_for_function('!document.querySelector(".nw-camera-layer,.nw-pan-ink,.nav-drag")')
        frames[label] = ui('map').evaluate(FRAME)
    open_map()
    capture('replace')
    page.mouse.move(825,600)
    page.mouse.down(button='middle')
    page.mouse.move(150,800,steps=6)
    page.evaluate(CAMERA['RAF'])
    page.mouse.up(button='middle')
    capture('newDrag')
    with page.expect_download() as result:
        ui('save').click()
    row['drag'] = json.loads(result.value.path().read_bytes())['workspace']['view']['camera']
    open_map()
    ui('view-display').click()
    for mode in ('hybrid','physical','artistic'):
        button = ui('display-'+mode)
        button.click()
        expect(button).to_have_attribute('aria-pressed','true')
        capture(mode)
    ui('display-close').click()


def execute(engine,case,path,digest,output,behavior=False):
    require(not output.exists() and output.suffix=='.json','Expected a new JSON report')
    with sync_playwright() as pw:
        browser = launch(pw,engine)
        try:
            if case=='worlds':
                result = visit(browser,engine,path,digest,lambda page,row: worlds(page,row,behavior))
            elif case=='workers':
                result = workers(browser,engine,path,digest,behavior)
                if behavior:
                    result['control'] = visit(browser,engine,path,digest,camera_control)
            elif case=='studio':
                result = studio(browser,engine,path,digest)
            else:
                raise ValueError(case)
        finally:
            browser.close()
    with output.open('x') as stream:
        json.dump(result,stream,indent=2)
        stream.write('\n')
    print('PASS',case,engine,digest,flush=True)


def studio(browser,engine,path,digest):
    setup = dict(omitPlacement=False,landSeed=json.loads(LAND['PRESET'].read_bytes())['seed'])
    init = ('window.workerTest='+json.dumps(setup)+';\n'+(HERE/'browser-studio.js').read_text()+
            '\n'+COMMON['WORKER_OBSERVER'].read_text())

    def exercise(page,row):
        row.update(fixture=sha256(LAND['SOURCE'].read_bytes()).hexdigest(),
                   preset=sha256(LAND['PRESET'].read_bytes()).hexdigest())
        require(row['fixture']=='05cb8133297073f032d5071d04242ce094667411bd16093c9f6f6ccdd2ccec14'
                and row['preset']=='deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de',
                'Source map or Studio preset drift')
        world = LAND['exercise'](page,row,None,fixture_control=shared_landscape)
        row['fullHandoff'] = row['studio']['seeded']
        row['studio']['seeded'] = LAND['seeded_content'](studio_handoff(world,digest==REFERENCE))
        preview = page.evaluate('studioPreviewData()')
        row['preview'] = {k:LAND['seeded_content'](json.loads(preview[k])) for k in ('terrain','regional')}
        print('Studio previews',row['preview'],flush=True)
        replay = page.evaluate('studioReplay()')
        replay['seeded'] = LAND['seeded_content'](json.loads(replay.pop('scene')))
        if digest!=REFERENCE:
            # Studio now paints editable vegetation. Recreate the same
            # fixed-identity scene in a fresh worker to check exact pixels.
            repeat = page.evaluate('studioReplay()')
            repeat['seeded'] = LAND['seeded_content'](json.loads(repeat.pop('scene')))
            require(repeat==replay,'Nonrepeatable Studio scene or pixels')
        row['replay'] = replay
        print('Studio replay',replay,flush=True)

    result = visit(browser,engine,path,digest,exercise,init)
    CHECK['validate'](result)
    return result


def native_reference(browser,engine,path):
    # A separate disposable copy supplies the direct paint for the three
    # corrected warm camera paths. Functional checks always use original bytes.
    data = path.read_bytes()
    require(sha256(data).hexdigest()==REFERENCE,'Wrong native reference')
    anchor = b'starting=false;'
    require(data.count(anchor)==1,'Expected one startup boundary')
    hook = (TESTS/'rco06/live-render.js').read_bytes()
    injected = data.replace(anchor,hook+anchor)
    with TemporaryDirectory() as folder:
        copy = Path(folder)/'reference-probe.html'
        copy.write_bytes(injected)
        result = visit(browser,engine,copy,sha256(injected).hexdigest(),lambda page,row: CAMERA['terrain'](page,row,fixture_control=shared_landscape))
    return result


def report(studio_run,world_run,motion,native=None):
    result = dict(browser=studio_run['browser'],version=studio_run['version'],sha256=studio_run['sha256'],
                  studio=studio_run,worlds=world_run,workers=motion)
    CHECK['validate'](studio_run)
    require(set(world_run['worlds'])==set(FIXTURES),'Incomplete world coverage')
    for name,(digest,pose,buildings) in FIXTURES.items():
        scene = world_run['worlds'][name]
        require(scene['fixture']==digest and scene['pose']==dict(zip(('x','y','zoom'),pose)) and
                scene['kinds']['building']==buildings and scene['kinds']['terrainBand']==26,
                'Invalid scene evidence for '+name)
    pages = [studio_run,world_run,motion['live'],motion['blocked']]
    if 'control' in motion:
        pages.append(motion['control'])
    for case in pages:
        require(case['editorStarts']==case['scripts']==1 and case['mounts']==[1]*4,'Mount count')
        require(case['scriptSha256']==studio_run['scriptSha256'],'Mixed editor scripts')
        for field in ('browser','version','sha256'):
            require(case[field]==result[field],'Mixed '+field)
        require(case['passed'] and not case['errors'] and not case['externalRequests'],'Invalid page')
    for label in ('live','blocked'):
        trace = motion[label]['trace']
        require(not trace['errors'] and not trace['stale'],'Worker error or stale result')
    live, denied = motion['live']['trace'], motion['blocked']['trace']
    require(live['opened']==live['terminated']==live['revoked']==2 and live['prevented']
            and live['held']>0 and live['accepted']>0 and denied['denied']==denied['revoked']==1
            and denied['opened']==0,'Incomplete worker lifecycle')
    if native is not None:
        require(result['sha256']==REFERENCE,'Native reference must be RRS-05')
        result['native'] = native
    return result


def behavior_report(direct):
    motion = direct['workers']
    live,blocked,control = (motion[k] for k in ('live','blocked','control'))
    poses,frames = live['camera'],live['frames']
    start = {'cold','edited','undo','drag'}
    returns = {'replace','reopen','pan1','zoom-out','wheelBack','wheelReverse','wide','artistic'}
    travel = {'newDrag','restart','fallback','pan0','zoom-in','wheelIn','small','hybrid','physical'}
    require(set(frames)==set(poses)==start|returns|travel,'Incomplete camera observations')
    for field in ('camera','frames'):
        require(set(blocked[field])==start and all(blocked[field][k]==live[field][k] for k in start),
                'Worker fallback changed '+field)
    _,doc = CAMERA['fixture'](CAMERA['TRAILS'])
    require(poses['replace']==doc['workspace']['view']['camera'],'Wrong opened camera')
    for key in returns:
        require(frames[key]==frames['replace'],'View did not return exactly at '+key)
        require(all(abs(poses[key][axis]-value)<1e-8 for axis,value in poses['replace'].items()),
                'Wrong camera position at '+key)
    require(len({frames[key]['rgba'] for key in travel|{'replace'}})==len(travel)+1,
            'Camera or mode change did not repaint')
    require(set(control['frames'])=={'newDrag','replace','physical','hybrid','artistic'} and
            control['drag']==poses['newDrag'],'Incomplete clean camera control')
    for key,frame in control['frames'].items():
        require(frame==frames[key],'Fresh and warm editor disagree at '+key)
    worlds = direct['worlds']
    require(set(worlds['planted'])==set(FIXTURES),'Missing full map round trip')
    for name,planted in worlds['planted'].items():
        bare = worlds['worlds'][name]
        require(planted['count']>0 and planted['pose']==bare['pose'] and
                all(planted[key]['rgba']!=bare[key]['rgba'] for key in ('frame','png')),
                'Plants missing from view or export at '+name)
    studio = direct['studio']
    require(studio['saves']['before']==studio['saves']['reset']==studio['saves']['studioReset'],
            'Reset did not recover the initial map')
    require(studio['saves']['edited']==studio['saves']['reopened']!=studio['saves']['before'],
            'Edited map did not survive a round trip')
    require(studio['preview']['terrain']!=studio['preview']['regional'],'No regional generation')
    return dict(cameraFrames=len(frames),fallbackFrames=len(start),controlFrames=len(control['frames']),
                returned=sorted(returns),worlds=list(FIXTURES),studioReplay=studio['replay'])


def compare(reference,direct):
    require(reference['passed'] and reference['sha256']==REFERENCE,'Invalid baseline')
    for key in ('browser','version'):
        require(reference[key]==direct[key],'Different '+key)
    require(reference['worlds']['worlds']==direct['worlds']['worlds'],'Dense or hill map drift')
    before,after = reference['studio'],direct['studio']
    landscape = CHECK['compare'](before,after,direct['sha256'])
    require(before['preview']==after['preview'],'Different generated preview documents')
    for key in ('pose','seeded'):
        require(before['replay'][key]==after['replay'][key],'Different fixed-identity Studio '+key)
    require(before['replay']['rgba']!=after['replay']['rgba'],'Expected editable Studio artwork')

    old,new = reference['workers'],direct['workers']
    for key in ('live','blocked'):
        require(old[key]['camera']==new[key]['camera'],'Different saved camera')
        for field in ('opened','terminated','revoked','stale','denied','wheel'):
            require(old[key]['trace'][field]==new[key]['trace'][field],'Worker drift '+field)
    require(old['blocked']['frames']==new['blocked']['frames'],'Worker fallback pixels')
    a,b = old['live']['frames'],new['live']['frames']
    require(len(a)==len(b)==21 and len(new['blocked']['frames'])==4 and set(a)==set(b),'Frame set')
    native = reference['native']
    require(new['live']['camera']['newDrag']==native['sizes']['newDrag']['camera'],
            'Unexpected drag endpoint')
    require(a['newDrag']==native['drag']['captured'],'Cannot reconstruct original drag')
    require(b['newDrag']==native['drag']['direct'],'Different direct drag artwork')
    for mode in ('hybrid','physical'):
        require(a[mode]==native['reused'][mode],'Cannot reconstruct historical '+mode)
        require(b[mode]==native['cold'][mode]==native['fresh'][mode],'Different native '+mode)
    # RRS-05 can repaint idle edges while toggling modes. Require the
    # actual native artwork on return, as in the dedicated Artistic test.
    require(b['wheelBack']==b['wide']==b['artistic']==native['fresh']['wide'],
            'Wheel or Artistic failed to restore the original wide artwork')
    require(old['live']['camera']['wheelBack']==dict(x=306,y=151,zoom=10.000000000000002),
            'Unexpected wheel endpoint')
    for label in ('zoom-out','wheelReverse','reopen','pan1'):
        require(a[label]==b[label]==b['wheelBack'],'Wrong wheel return')
    changed = sorted(k for k in a if a[k]!=b[k])
    require(set(changed)<={'newDrag','wheelBack','hybrid','physical','artistic'},'Unexpected camera changes '+str(changed))
    return dict(landscape=landscape,worlds=list(direct['worlds']['worlds']),cameraFrames=len(a),
                fallbackFrames=len(new['blocked']['frames']),warmDifferences=changed,
                studioPreview=after['preview'],studioReplay=after['replay'])


def load_parts(parts):
    return tuple(json.loads(path.read_bytes()) for path in parts)


def seal_motion(baseline,native):
    # RCO-06 recorded untouched pages separately from the direct paint probe.
    # Retain their digests so each carry-forward can be audited.
    old,comparison = load_parts((baseline,native))
    require(old['passed'] and comparison['passed'] and not old['errors'] and
            not old['externalRequests'] and old['sha256']==comparison['reference']==REFERENCE and
            old['browser']==comparison['browser'] and old['version']==comparison['version'],
            'Wrong sealed run')
    frames = comparison['referenceTerrain']
    require(frames['editorStarts']==frames['scripts']==1 and frames['mounts']==[1]*4,
            'Invalid reference probe')
    motion = {key:dict(old[key],**{k:old[k] for k in ('browser','version','sha256','passed',
               'errors','externalRequests')}) for key in ('live','blocked')}
    motion['sourceReports'] = dict(camera=sha256(baseline.read_bytes()).hexdigest(),
                                   native=sha256(native.read_bytes()).hexdigest())
    return motion,frames


def write_report(path,data):
    with path.open('x') as stream:
        json.dump(data,stream,indent=2)
        stream.write('\n')


def assemble(args):
    require(not args.output.exists() and args.output.suffix=='.json','Expected a fresh JSON path')
    require(sha256(args.html.read_bytes()).hexdigest()==args.sha256,'Wrong input HTML')
    historical = args.sha256==REFERENCE
    if args.behavior:
        require(not historical and not any((args.reference,args.sealed_motion,args.parts)),
                'Behavior checks require a fresh current editor run')
    else:
        require(historical==(args.reference is None),'Supply --reference only for the candidate')
    require(historical or not args.sealed_motion,'The candidate requires new worker tests')
    source = None
    if args.reference:
        source = json.loads(args.reference.read_bytes())
        require(source['passed'] and source['sha256']==REFERENCE and
                source['browser']==args.browser,'Wrong reference report')
    with TemporaryDirectory() as directory:
        paths = args.parts or [Path(directory)/(case+'.json') for case in ('studio','worlds','workers')]
        if not args.parts:
            for case,path in zip(('studio','worlds','workers'),paths):
                if case!='workers' or not args.sealed_motion:
                    execute(args.browser,case,args.html,args.sha256,path,args.behavior)
        land,world = load_parts(paths[:2])
        native = None
        if args.sealed_motion:
            moving,native = seal_motion(*args.sealed_motion)
        else:
            moving = json.loads(paths[2].read_bytes())
            if historical:
                with sync_playwright() as pw:
                    browser = launch(pw,args.browser)
                    try:
                        native = native_reference(browser,args.browser,args.html)
                    finally:
                        browser.close()
        result = report(land,world,moving,native)
        require(result['browser']==args.browser and result['sha256']==args.sha256,'Wrong observations')
        require(land['scriptSha256']==script_digest(args.html.read_bytes()),'Wrong observed script')
        require(result['studio']['preview']['regional']==result['studio']['replay']['seeded'],
                'Worker replay changed the generated world')
        if args.behavior:
            result['behavior'] = behavior_report(result)
        if source:
            result['reference'] = REFERENCE
            result['referenceReport'] = sha256(args.reference.read_bytes()).hexdigest()
            result['comparison'] = compare(source,result)
        require(sha256(args.html.read_bytes()).hexdigest()==args.sha256,'Editor changed during test')
        result['passed'] = True
        write_report(args.output,result)
        print('PASS',args.browser,args.output,flush=True)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('browser',choices=('chromium','firefox'))
    parser.add_argument('html',type=Path)
    parser.add_argument('sha256')
    parser.add_argument('output',type=Path)
    parser.add_argument('--reference',type=Path)
    parser.add_argument('--behavior',action='store_true',help='Check current editor behavior with fresh observations')
    parser.add_argument('--case',choices=('studio','worlds','workers'),help='Capture one raw section')
    parser.add_argument('--sealed-motion',nargs=2,type=Path,metavar=('HISTORICAL','COMPARISON'))
    parser.add_argument('--parts',nargs='+',type=Path,help='Assemble captured Studio, worlds and worker JSON')
    args = parser.parse_args()
    if args.case:
        if args.behavior or args.parts or args.reference or args.sealed_motion:
            parser.error('Use --case only when capturing a new observation')
        execute(args.browser,args.case,args.html,args.sha256,args.output)
        raise SystemExit
    if args.parts and len(args.parts)!=(2 if args.sealed_motion else 3):
        parser.error('Expected Studio and worlds, plus workers when collecting new motion checks')
    assemble(args)
