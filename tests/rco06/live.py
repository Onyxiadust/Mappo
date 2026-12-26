"""Check camera behavior and the real embedded ground worker on a trusted offline HTML file."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parent
TESTS = HERE.parent
common = runpy.run_path(str(TESTS/'rco02/browser.py'))
require = common['require']
FRAME = runpy.run_path(str(TESTS/'rco05/browser.py'))['FRAME']
FILES = {
    'Wayfarers-RDA-17': '05cb8133297073f032d5071d04242ce094667411bd16093c9f6f6ccdd2ccec14',
    'Old-Trails-RDA-15A': 'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611'
}
REFERENCE = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
VIEWPORT = dict(width=1432,height=1000)
WAY, TRAILS = FILES
RAF = 'async () => {for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)}'


def fixture(name):
    path = TESTS/('rrs/fixtures/'+name+'.mappo.json')
    data = path.read_bytes()
    require(sha256(data).hexdigest() == FILES[name], 'Fixture drift')
    return path, json.loads(data)


def exercise(page, report, blocked, digest=None, fixture_control=None, *, historical_view=True):
    frames = report['frames'] = {}
    poses = report['camera'] = {}

    def ui(key):
        return page.locator('#nw-'+key)

    def trace():
        return page.evaluate('window.workerTrace')

    def open_map(name):
        path, doc = fixture(name)
        source = (dict(name=path.name, mimeType='application/json',
                       buffer=json.dumps(fixture_control(doc),separators=(',',':')).encode()) if fixture_control else path)
        ui('open').set_input_files(source)
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'], timeout=90000)
        if historical_view and name == TRAILS and (TESTS/'rw06/reference.json').is_file():
            runpy.run_path(str(TESTS/'rw06/reference_view.py'))['reference_view'](page,digest or report['sha256'])
        page.mouse.move(4,4)
        page.evaluate(RAF)
        require(state()['id'] == doc['project']['world']['id'], 'Wrong map')
        return doc

    def state():
        return page.evaluate('''() => {
          const s = Mappo.world.getSnapshot();
          return {id:s.project.world.id, revision:s.revision, coverage:s.canvas.groundCoverage};
        }''')

    def capture(label):
        page.mouse.move(4,4)
        page.wait_for_timeout(500)
        page.wait_for_function('!document.querySelector(".nw-camera-layer,.nw-pan-ink,.nav-drag")')
        frames[label] = ui('map').evaluate(FRAME)
        require(frames[label]['width'] > 0 and frames[label]['height'] > 0, 'Empty canvas')
        with page.expect_download() as result:
            page.evaluate('document.querySelector("#nw-save").click()')
        saved = json.loads(result.value.path().read_bytes())
        poses[label] = saved['workspace']['view']['camera']
        print(label, poses[label], frames[label]['rgba'][:10], flush=True)
        return frames[label]

    def drag(x=150,y=800):
        page.mouse.move(825,600)
        page.mouse.down(button='middle')
        page.mouse.move(x,y,steps=6)
        page.evaluate(RAF)

    def release():
        page.mouse.up(button='middle')
        page.mouse.move(4,4)
        page.evaluate(RAF)

    def observe(condition):
        try:
            page.wait_for_function(condition,timeout=12000)
        except Exception:
            print('Worker at timeout', trace(), flush=True)
            raise

    doc = open_map(WAY)
    initial = capture('cold')
    require(poses['cold'] == doc['workspace']['view']['camera'], 'Startup pose')
    before = state()
    ui('view-display').click()
    coverage = ui('display-coverage')
    expect(coverage).to_have_value(str(before['coverage']))
    coverage.press('Home')
    ui('display-close').click()
    edited = state()
    require(edited['revision'] > before['revision'] and edited['coverage']==0, 'Edit missing')
    require(capture('edited') != initial, 'Edit not visible')
    ui('undo').click()
    require(state()['coverage']==before['coverage'], 'Undo failed')
    require(capture('undo')!=frames['edited'],'Undo left edited artwork')
    drag()
    if blocked:
        observe('workerTrace.denied===1')
        release()
        capture('drag')
        require(trace()['revoked']==1 and trace()['opened']==0, 'Denied worker cleanup')
        return
    observe('workerTrace.held>0')
    release()
    capture('drag')
    require(poses['drag'] != poses['cold'], 'Drag did not move')
    first = trace()
    require(first['opened']==1 and first['revoked']==1 and first['stale']==first['accepted']==0,
            'Held batch entered cache')
    print('First batch held',first['held'],flush=True)
    open_map(TRAILS)
    require(capture('replace') != initial, 'Old map retained')
    previous = trace()['warms']
    drag()
    observe('workerTrace.warms>'+str(previous))
    page.evaluate('groundQA.release()')
    observe('workerTrace.accepted>0')
    second = trace()
    print('Fresh rows after map change',second['accepted'],flush=True)
    require(not second['stale'], 'Superseded rows admitted')
    require(second['batches'][0]['segments'] and second['batches'][1]['segments'] and
            second['batches'][0]['segments'] != second['batches'][1]['segments'], 'Geometry not refreshed')
    release()
    capture('newDrag')
    page.evaluate('groundQA.expire()')
    require(trace()['terminated']==1,'Idle worker still live')
    drag(120,440)
    observe('workerTrace.opened===2')
    print('Worker retirement',trace()['terminated'],flush=True)
    require(trace()['terminated']==2 and trace()['prevented'] and not trace()['stale'], 'Worker retirement')
    release()
    capture('restart')
    drag(102,770)
    page.wait_for_timeout(200)
    release()
    capture('fallback')
    require(trace()['opened']==2==trace()['revoked'], 'Failed worker retried or URL leaked')
    require(poses['fallback']!=poses['restart'] and frames['restart']!=frames['fallback'],
            'Navigation stopped after worker failure')

    open_map(TRAILS)
    baseline = state()
    origin = capture('reopen')
    require(poses['reopen']==poses['replace'], 'Reopened view')
    for i,(x,y) in enumerate(((755,585),(895,615))):
        drag(x,y)
        release()
        capture('pan'+str(i))
    require(poses['pan0']!=poses['reopen']==poses['pan1'],'Pan reversal')
    require(frames['pan0']!=origin,'Pan had no visible effect')

    for direction in ('in','out'):
        ui('zoom-'+direction).click()
        ui('zoom-'+direction).click()
        capture('zoom-'+direction)
    require(poses['zoom-in']['zoom']>poses['zoom-out']['zoom'] and
            poses['zoom-out']==poses['reopen'], 'Zoom reversal')

    page.emulate_media(reduced_motion='reduce')
    for label,steps in (('wheelIn',[-80,-80]),('wheelBack',[80,80]),
                        ('wheelReverse',[-55,55,-55,55])):
        page.mouse.move(845,580)
        for dy in steps:
            page.mouse.wheel(0,dy)
            page.evaluate(RAF)
        page.wait_for_timeout(650)
        capture(label)
    require(poses['wheelIn']['zoom']>poses['zoom-out']['zoom'],'No wheel input')
    for label in ('wheelBack','wheelReverse'):
        require(all(abs(value-poses['reopen'][key])<1e-8 for key,value in poses[label].items()),
                'Wrong reversal pose '+label)
    require(trace()['wheel']==[-80,-80,80,80,-55,55,-55,55],'Missing wheel event')

    page.set_viewport_size(dict(width=980,height=740))
    smaller = capture('small')
    require(smaller['width']<origin['width'] and smaller['height']<origin['height'], 'Backing resize')
    page.set_viewport_size(VIEWPORT)
    restored = capture('wide')
    require(restored['width']==origin['width'] and restored['height']==origin['height'], 'Restore size')
    ui('view-display').click()
    for mode in ('hybrid','physical','artistic'):
        control = ui('display-'+mode)
        control.click()
        expect(control).to_have_attribute('aria-pressed','true')
        capture(mode)
    ui('display-close').click()
    require(len({frames[k]['rgba'] for k in ('hybrid','physical','artistic')})==3, 'Display modes')
    require(state()==baseline,'Navigation or display changed the world')
    require(trace()['opened']==trace()['terminated']==2, 'Worker leaked or retried')


def render(page,row):
    path, doc = fixture(WAY)
    world = page.evaluate('text=>liveRender.open(text)',path.read_text())
    require(world==doc['project']['world']['id'], 'Wrong oracle map')
    row['late'] = page.evaluate('liveRender.late()')
    row['samples'] = page.evaluate('liveRender.compare()')
    print('PASS late-frame ordering and native camera comparisons',flush=True)


def terrain(page,row,fixture_control=None):
    path, doc = fixture(TRAILS)
    text = json.dumps(fixture_control(doc),separators=(',',':')) if fixture_control else path.read_text()
    world = page.evaluate('text=>liveRender.open(text)',text)
    require(world==doc['project']['world']['id'], 'Wrong terrain map')
    row.update(page.evaluate('liveRender.terrain()'))


def check_terrain(reference,actual):
    """Resolve the three warm-history cases against independent, full native paints."""
    old, new = actual['referenceTerrain'], actual['candidateTerrain']
    checks = actual['nativeChecks'] = {}
    require(old['sizes']==new['sizes'] and old['fresh']==new['fresh'] and
            old['cold']==new['cold'], 'Different native or cold results between builds')
    for label in ('small','hybrid','physical'):
        size = old['sizes']['small' if label=='small' else 'wide']
        warm = reference['live']['frames'][label]
        measured = actual['live']['frames'][label]
        original = old['fresh']['compact'] if label=='small' else old['reused'][label]
        native = old['fresh']['full' if label=='small' else label]
        cold = old['cold'][label]
        checks[label] = dict(referenceWarm=warm,referenceReconstructed=original,
                             referenceCold=cold,fullNative=native,candidate=measured)
        print(label,'warm',warm['rgba'],'cold',cold['rgba'],'candidate',measured['rgba'],flush=True)
        require(actual['live']['camera'][label]==reference['live']['camera'][label]==size['camera'],
                'Native pose mismatch at '+label)
        require(warm==original, 'Cannot reproduce historical view at '+label)
        require(measured==native==cold, 'Expected exact cold and native pixels at '+label)
        if label!='small':
            require(new['reused'][label]==native, 'Stamp survived a backing change at '+label)


def check_roundoff(reference,actual):
    """A one-step floating-point difference must preserve the prior sharp view."""
    old, new = reference['live'], actual['live']
    original = dict(x=306,y=151,zoom=10)
    endpoint = dict(x=306,y=151,zoom=10.000000000000002)
    proof = actual['roundoff'] = dict(
        camera=new['camera']['wheelBack'],originalCamera=new['camera']['zoom-out'],
        referenceWarm=old['frames']['wheelBack'],referenceOriginal=old['frames']['zoom-out'],
        original=new['frames']['zoom-out'],reversal=new['frames']['wheelReverse'],
        candidate=new['frames']['wheelBack'],fullNative=actual['referenceTerrain']['fresh']['wide'])
    require(old['camera']['wheelBack']==new['camera']['wheelBack']==endpoint, 'Wheel endpoint')
    for key in ('reopen','zoom-out','wheelReverse'):
        require(old['camera'][key]==new['camera'][key]==original, 'Original camera at '+key)
        require(old['frames'][key]==new['frames'][key]==proof['candidate']==proof['fullNative'],
                'Wheel return differs from the original or native pixels at '+key)
    print('wheelBack warm',proof['referenceWarm']['rgba'],'original',proof['original']['rgba'],
          'candidate',proof['candidate']['rgba'],flush=True)


def compare(reference, actual):
    require(reference['passed'] and reference['sha256']==REFERENCE, 'Wrong reference')
    for key in ('browser','version','fixtures'):
        require(actual[key]==reference[key],'Different '+key)
    diff = []
    for key in ('samples','late'):
        if actual['render'][key] != reference['render'][key]:
            diff.append('render.'+key)
    for case in ('live','blocked'):
        for key in ('frames','camera'):
            expected, measured = reference[case][key], actual[case][key]
            for label in sorted(set(expected)|set(measured)):
                if expected.get(label)!=measured.get(label):
                    diff.append('.'.join((case,key,label)))
        for key in ('opened','terminated','revoked','stale','denied','wheel'):
            if reference[case]['trace'][key]!=actual[case]['trace'][key]:
                diff.append(case+'.trace.'+key)
    actual.update(reference=REFERENCE,differences=diff)
    check_terrain(reference,actual)
    check_roundoff(reference,actual)
    proven = {'live.frames.'+k for k in (*actual['nativeChecks'],'wheelBack')}
    unexpected = [d for d in diff if d not in proven]
    require(not unexpected,'Unexpected reference differences '+str(unexpected))
    print('PASS exact camera and native checks. Warm reference differences',diff,flush=True)


def run(args, report):
    data = args.html.read_bytes()
    report.update(sha256=sha256(data).hexdigest(),bytes=len(data),browser=args.browser,fixtures=FILES)
    require(report['sha256']==args.sha256,'Wrong input HTML')
    if args.reference:
        historical = args.reference_html.read_bytes()
        require(sha256(historical).hexdigest()==REFERENCE,'Wrong historical HTML')
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        opts = dict(executable_path=os.getenv(args.browser.upper()))
        if args.browser=='chromium':
            opts.update(args=['--disable-gpu','--disable-dev-shm-usage'])
        browser = getattr(pw,args.browser).launch(**opts)
        report['version'] = browser.version
        errors = report['errors'] = []
        requests = report['externalRequests'] = []

        def visit(key, content, init, check):
            row = report[key] = {}
            scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>',content.decode(),re.I|re.S)
            require(len(scripts)==1,'Expected one inline script')
            expected = sha256(scripts[0].replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
            path = Path(folder).resolve()/(key+'.html')
            path.write_bytes(content)
            url = path.as_uri()
            context = browser.new_context(offline=True,service_workers='block',
                                          viewport=VIEWPORT,device_scale_factor=1)
            context.on('request', lambda r: requests.append(r.url)
                       if r.url!=url and not r.url.startswith(('blob:','data:')) else None)
            page = context.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('websocket',lambda ws:requests.append(ws.url))
            page.set_default_timeout(90000)
            page.add_init_script(script=common['OBSERVE_MOUNT']+init)
            try:
                response = page.goto(url)
                if args.browser=='chromium':
                    require(response.body()==content,'Wrong navigation bytes')
                require(page.evaluate(common['LOADED'])['scriptSha256']==expected,'Wrong loaded script')
                check(page, row)
                row.update(page.evaluate(common['LOADED']))
                require(row['scriptSha256']==expected,'Script changed')
                require(row['editorStarts']==1 and row['mounts']==[1]*4,'Unexpected editor count')
                require(not (row.get('trace') or {}).get('errors') and not errors,'Browser error')
                require(not requests and page.url==url and len(context.pages)==1,'External activity')
                require(path.read_bytes()==content and data==args.html.read_bytes(),'Candidate changed')
            finally:
                context.close()

        try:
            anchor = b'starting=false;'
            injection = (HERE/'live-render.js').read_bytes()
            def hooked(content):
                require(content.count(anchor)==1,'Expected a unique startup boundary')
                return content.replace(anchor,injection+anchor)
            visit('render',hooked(data),'',render)
            if args.reference:
                visit('referenceTerrain',hooked(historical),'',terrain)
                visit('candidateTerrain',hooked(data),'',terrain)
                require(args.reference_html.read_bytes()==historical,'Reference changed')
            init = (HERE/'live-worker.js').read_text()
            for blocked in (False, True):
                visit('blocked' if blocked else 'live', data,
                      'window.denyGround='+json.dumps(blocked)+';\n'+init,
                      lambda page,row:exercise(page,row,blocked,args.sha256))
            if args.browser=='firefox':
                require(report['live']['trace']['layers']>0, 'No live transform layer')
            for field in ('frames','camera'):
                for label,value in report['blocked'][field].items():
                    require(report['live'][field][label]==value, 'Fallback diverged at '+label)
        finally:
            browser.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('browser',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('sha256')
    parser.add_argument('output',type=Path)
    parser.add_argument('--reference',type=Path)
    parser.add_argument('--reference-html',type=Path)
    args = parser.parse_args()
    if bool(args.reference)!=bool(args.reference_html):
        parser.error('Supply both the historical report and historical HTML for comparison')
    if args.output.exists() or args.output.suffix!='.json':
        parser.error('Use a fresh JSON report path')
    report = dict(passed=False)
    try:
        run(args,report)
        if args.reference:
            compare(json.loads(args.reference.read_bytes()),report)
        report['passed'] = True
    finally:
        args.output.write_text(json.dumps(report,indent=2)+'\n')
