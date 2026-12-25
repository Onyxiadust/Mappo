"""Exercise a verified offline editor with real input. Retain optional historical comparison."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

TESTS = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(TESTS/'rco02/browser.py'))
require = common['require']
FRAME = runpy.run_path(str(TESTS/'rco05/browser.py'))['FRAME']
REFERENCE = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
WAY = 'fixtures/Wayfarers-RDA-17'
BANK = 'performance/Bank-Fit-Bridges'
FILES = {
    WAY: '05cb8133297073f032d5071d04242ce094667411bd16093c9f6f6ccdd2ccec14',
    BANK: 'ea40016807b4426dea819295fb84084c01e22ecb38a201987fb6068557eec5f2'
}
PARCEL = 'e:94b39a817a5b4a1393fcc37787ccbee7:21'
BUILDING = 'e:94b39a817a5b4a1393fcc37787ccbee7:22'
ROAD = 'e:c763dc424e92ae73b9c722599ed50d91:1428'
BRIDGE = 'e:c763dc424e92ae73b9c722599ed50d91:1429'
VIEW = dict(width=1432,height=1000)
STATE = """async () => {
  const s = Mappo.world.getSnapshot();
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  const hash = await crypto.subtle.digest('SHA-256',bytes);
  return {revision:s.revision,world:s.project.world.id,
          digest:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')};
}"""


def fixture(key,camera,control=None):
    data = (TESTS/'rrs'/(key+'.mappo.json')).read_bytes()
    require(sha256(data).hexdigest()==FILES[key],'Changed fixture '+key)
    doc = json.loads(data)
    if control:
        doc = control(doc)
    doc['workspace'] = dict(schemaVersion=2,view=dict(camera=camera,fitOnLoad=False))
    return json.dumps(doc,separators=(',',':')).encode()


def entity(doc,key):
    return next(e for e in doc['project']['world']['entities'] if e['id']==key)


def boundary(doc):
    return entity(doc,PARCEL)['geometry']['polygons'][0]['outer']


def exercise(page,row,control,behavior=False):
    events = row['events'] = {}
    frames = row['frames'] = {}
    saves = row['saves'] = {}
    camera = box = None

    def ui(key):
        return page.locator('#nw-'+key)

    def settle():
        page.evaluate('async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)}')
        require(not row['errors'],str(row['errors']))

    def state(key,expected=None):
        settle()
        value = page.evaluate(STATE)
        if expected is not None:
            require(value==expected,'Accepted map changed during '+key)
        events[key] = value
        return value

    def capture(key):
        frames[key] = ui('map').evaluate(FRAME)
        print(key,frames[key]['rgba'][:12],flush=True)
        return frames[key]

    def open_map(data):
        nonlocal camera,box
        doc = json.loads(data)
        camera = doc['workspace']['view']['camera']
        page.mouse.move(4,4)
        ui('open').set_input_files(dict(name='Map.mappo.json',mimeType='application/json',buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'],timeout=90000)
        settle()
        box = ui('map').bounding_box()
        require(page.evaluate(STATE)['world']==doc['project']['world']['id'],'Wrong map')

    def save(key,prior=None):
        with page.expect_download() as dl:
            ui('save').click()
        data = dl.value.path().read_bytes()
        doc = json.loads(data)
        require(doc['workspace']['view']['camera']==camera,'Camera drift at '+key)
        stable = {k:v for k,v in doc.items() if k!='savedAt'}
        digest = sha256(json.dumps(stable,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        saves[key] = dict(camera=camera,digest=digest)
        if prior:
            require(saves[key]==saves[prior],'Expected '+prior+' after '+key)
        return data,doc

    def at(x,y):
        z = camera['zoom']
        return (round(box['x']+box['width']/2+(x-camera['x'])*z),
                round(box['y']+box['height']/2-(y-camera['y'])*z))

    def hover(name,point,prefix,expected):
        require(page.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id',point)=='nw-map',
                'Obscured map point '+name)
        page.mouse.move(*point)
        state(name,expected)
        hint = ui('hover').text_content()
        require(hint.startswith(prefix),name+' hover was '+hint)
        events[name] = dict(events[name],point=point,hint=hint)

    def card(name,target,title,expected):
        expect(ui('editor-card')).to_be_visible()
        expect(ui('editor-card')).to_have_attribute('data-mode','object')
        expect(ui('selected-id')).to_have_text(target)
        expect(ui('card-title')).to_have_text(title)
        expect(ui('entity')).to_have_value(target)
        rect = ui('editor-card').bounding_box()
        require(rect and rect['x']>=0 and rect['y']>=0 and
                rect['x']+rect['width']<=VIEW['width']+1 and rect['y']+rect['height']<=VIEW['height']+1,
                'Popup clipped '+name)
        events[name] = dict(state(name,expected),target=target,title=title)

    def close():
        ui('card-close').click()
        expect(ui('editor-card')).to_be_hidden()
        page.mouse.move(4,4)
        settle()

    way = fixture(WAY,dict(x=107.5,y=61.75,zoom=31),control)
    open_map(way)
    _,doc = save('wayfarers')
    require(doc['project']==json.loads(way)['project'],'Wayfarers project')
    first = state('first')
    plain = capture('plain')
    building,street = at(105.3,65.4),at(104.1,60.8)
    hover('roof',building,'Hover: building',first)
    require('overlapping' in events['roof']['hint'],'Missing overlapping candidates')
    require(capture('roofHover')!=plain,'No building hover')
    hover('street',street,'Hover: parcel',first)
    require(capture('parcelHover')!=frames['roofHover'],'Stale hovered object')
    page.mouse.move(4,4)
    state('pointerLeft',first)
    require(capture('cleared')==plain,'Hover left stale pixels')
    page.mouse.click(*building)
    card('building',BUILDING,'Building',first)
    capture('roofSelected')
    if behavior:
        require(frames['roofSelected']!=plain,'No visible building selection')
    close()
    expect(ui('selected-id')).to_have_text(BUILDING)
    state('cardClosed',first)
    page.mouse.click(*building,button='right')
    expect(ui('context-menu')).to_be_visible()
    expect(ui('context-select-overlap')).to_be_enabled()
    page.keyboard.press('Escape')
    expect(ui('context-menu')).to_be_hidden()
    state('menuDismissed',first)
    page.mouse.click(*street)
    card('parcel',PARCEL,'Parcel',first)
    ring = boundary(doc)
    edges = [at((a['x']+b['x'])/2,(a['y']+b['y'])/2) for a,b in zip(ring,ring[1:]+ring[:1])]
    for pt in edges:
        page.mouse.move(*pt)
        settle()
        require(not ui('edge-plus').is_visible(),'Vertex affordance outside V')
    page.keyboard.press('v')
    expect(ui('vertex-mode')).to_have_value('points')
    expect(ui('vertex-index').locator('option')).to_have_count(len(ring)+1)
    card('parcelVertices',PARCEL,'Parcel',first)
    for pt in edges:
        page.mouse.move(*pt)
        settle()
        if ui('edge-plus').is_visible():
            break
    else:
        raise RuntimeError('No editable midpoint')
    events['midpoint'] = pt
    state('vertexHover',first)
    page.mouse.click(*pt)
    expect(ui('vertex-index').locator('option')).to_have_count(len(ring)+2)
    inserted = state('inserted')
    require(inserted['revision']>first['revision'],'No accepted vertex edit')
    page.keyboard.press('v')
    expect(ui('vertex-mode')).to_have_value('off')
    expect(ui('edge-plus')).to_be_hidden()
    card('exitVertices',PARCEL,'Parcel',inserted)
    close()
    edited,changed = save('inserted')
    require(len(boundary(changed))==len(ring)+1 and all(a in boundary(changed) for a in ring),
            'Vertex edit lost the original geometry')
    ui('undo').click()
    save('undone','wayfarers')
    ui('redo').click()
    save('redone','inserted')
    open_map(way)
    save('original','wayfarers')
    open_map(edited)
    save('reopened','inserted')
    restored = state('reopened')
    hover('reopenedHover',street,'Hover: parcel',restored)
    page.mouse.click(*street)
    card('reopenedParcel',PARCEL,'Parcel',restored)
    page.keyboard.press('v')
    expect(ui('vertex-index').locator('option')).to_have_count(len(ring)+2)
    page.keyboard.press('v')
    close()
    print('PASS popups, V-only editing, undo, redo and reopen',flush=True)

    bridge = fixture(BANK,dict(x=19,y=191,zoom=39),control)
    open_map(bridge)
    if not behavior and (TESTS/'rw06/reference.json').is_file():
        runpy.run_path(str(TESTS/'rw06/reference_view.py'))['reference_view'](page,row['sha256'])
    _,before = save('bank')
    accepted = state('bank')
    if behavior:
        capture('bridgePlain')
    center = at(19,191)
    hover('deck',center,'Hover: bridgeSpan',accepted)
    capture('deckHover')
    page.mouse.click(*center)
    card('bridge',BRIDGE,'Bridge',accepted)
    capture('deckSelected')
    for key,x,y in [('start',21.1,187.7),('end',17.3,193.9),('width',20.42,191.63)]:
        handle = at(x,y)
        hover('bridge'+key,handle,'Bridge '+key,accepted)
    page.mouse.down()
    page.mouse.move(handle[0]+18,handle[1]-11,steps=3)
    state('widthPreview',accepted)
    page.mouse.up()
    expect(ui('cancel')).to_be_visible()
    expect(ui('apply')).to_be_disabled()
    expect(ui('status')).to_contain_text('wet bridge abutment')
    events['blocked'] = ui('status').text_content()
    state('refused',accepted)
    ui('cancel').click()
    state('dismissed',accepted)
    if behavior:
        save('bankAfterDismiss','bank')
    hover('cycleFrom',center,'Hover: bridgeSpan',accepted)
    page.keyboard.press('c')
    card('carrier',ROAD,'Road',accepted)
    expect(ui('width-metres')).to_have_value('3')
    capture('carrierSelected')
    if behavior:
        for name in ('deckHover','deckSelected','carrierSelected'):
            require(frames[name]!=frames['bridgePlain'],'Missing bridge feedback at '+name)
        require(frames['deckSelected']!=frames['carrierSelected'],'Stale bridge selection')
    page.keyboard.press('v')
    expect(ui('vertex-mode')).to_have_value('points')
    card('roadVertices',ROAD,'Road',accepted)
    page.keyboard.press('v')
    expect(ui('vertex-mode')).to_have_value('off')
    ui('width-metres').fill('2.5')
    ui('width-metres').press('Enter')
    expect(ui('apply')).to_be_enabled()
    state('roadReview',accepted)
    ui('apply').click()
    narrower = state('narrower')
    require(narrower['revision']>accepted['revision'],'No accepted road edit')
    narrowed,after = save('narrowed')
    # The original deck has the carrier's width. Narrowing the carrier
    # also narrows the deck and fits both abutments to the new banks.
    prior, = entity(before,BRIDGE)['geometry']['intervals']
    fitted, = entity(after,BRIDGE)['geometry']['intervals']
    require(entity(after,ROAD)['payload']['width']==entity(after,BRIDGE)['payload']['deckWidth']==2.5,
            'Expected a matching carrier and deck width')
    require(fitted['carrierId']==ROAD and prior['fromDistance']<fitted['fromDistance']<
            fitted['toDistance']<prior['toDistance'],'Expected both ends to refit')
    events['fitted'] = fitted
    ui('undo').click()
    save('roadUndo','bank')
    ui('redo').click()
    save('roadRedo','narrowed')
    if behavior:
        open_map(bridge)
        save('roadOriginal','bank')
        open_map(narrowed)
        save('roadReopened','narrowed')
    print('PASS bridge handles, refusal, carrier cycle, road edit and history',flush=True)


def visit(browser,engine,path,digest,control=None,behavior=False):
    data = path.read_bytes()
    require(sha256(data).hexdigest()==digest,'Wrong editor bytes')
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>',data.decode(),re.I|re.S)
    require(len(scripts)==1,'Expected one inline script')
    expected = sha256(scripts[0].replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
    row = dict(sha256=digest,errors=[],externalRequests=[])
    with TemporaryDirectory() as temp:
        local = Path(temp).resolve()/'editor.html'
        local.write_bytes(data)
        url = local.as_uri()
        context = browser.new_context(offline=True,service_workers='block',viewport=VIEW,device_scale_factor=1)
        try:
            context.on('request',lambda r:row['externalRequests'].append(r.url)
                       if r.url!=url and not r.url.startswith(('blob:','data:')) else None)
            page = context.new_page()
            page.on('pageerror',lambda e:row['errors'].append(str(e)))
            page.on('websocket',lambda ws:row['externalRequests'].append(ws.url))
            page.set_default_timeout(90000)
            page.add_init_script(script=common['OBSERVE_MOUNT'])
            response = page.goto(url)
            if engine=='chromium':
                require(response.body()==data,'Wrong navigation bytes')
            require(page.evaluate(common['LOADED'])['scriptSha256']==expected,'Wrong loaded script')
            page.locator('#nw-startup').wait_for(state='detached')
            exercise(page,row,control,behavior)
            row.update(page.evaluate(common['LOADED']))
            require(row['scriptSha256']==expected and row['editorStarts']==1 and row['mounts']==[1]*4,
                    'Script or mount changed')
            require(not row['errors'] and not row['externalRequests'] and page.url==url and
                    len(context.pages)==1,'Unexpected errors or activity')
            require(local.read_bytes()==data==path.read_bytes(),'Editor changed during test')
            return row
        finally:
            context.close()


def launch(pw,engine):
    opts = dict(executable_path=os.getenv(engine.upper()))
    if engine=='chromium':
        opts.update(args=['--disable-gpu','--disable-dev-shm-usage'])
    return getattr(pw,engine).launch(**opts)


def main(args,report):
    require(args.sha256!=REFERENCE,'Expected an independent candidate')
    # Cross-editor saves, pixels and snapshot IDs must come from the same
    # landscape. Repeat all edits on untouched maps with vegetation as well.
    control = None
    current = json.loads((TESTS/'rdg06b/reference.json').read_bytes())['sha256']
    if args.behavior:
        require(args.sha256==current,'Behavior checks require the current verified editor')
        report['mode'] = 'behavior'
    if args.sha256 == current:
        control = runpy.run_path(str(TESTS/'rco08/browser.py'))['shared_landscape']
    with sync_playwright() as pw:
        for engine in ('chromium','firefox'):
            browser = launch(pw,engine)
            try:
                result = report[engine] = dict(version=browser.version)
                if not args.behavior:
                    result['reference'] = visit(browser,engine,args.reference,REFERENCE,control)
                print(engine,'candidate',flush=True)
                result['candidate'] = visit(browser,engine,args.candidate,args.sha256,control,args.behavior)
                if not args.behavior:
                    for field in ('events','frames','saves'):
                        old,new = result['reference'][field],result['candidate'][field]
                        diff = [k for k in sorted(set(old)|set(new)) if old.get(k)!=new.get(k)]
                        require(not diff,engine+' '+field+' differ at '+str(diff))
                if control:
                    full = result['planted'] = visit(browser,engine,args.candidate,args.sha256,behavior=args.behavior)
                    if args.behavior:
                        require(full['events']['fitted']==result['candidate']['events']['fitted'],
                                'Vegetation altered the bridge refit')
                    for key in ('wayfarers','bank'):
                        require(full['saves'][key]!=result['candidate']['saves'][key],key+' missing vegetation')
                result['passed'] = True
            finally:
                browser.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference',type=Path,nargs='?')
    parser.add_argument('--behavior',action='store_true',help='Use the current editor with its normal display settings')
    parser.add_argument('candidate',type=Path)
    parser.add_argument('sha256')
    parser.add_argument('output',type=Path)
    args = parser.parse_args()
    if args.behavior != (args.reference is None):
        parser.error('Use either --behavior or a historical reference')
    if args.output.exists() or args.output.suffix!='.json':
        parser.error('Use a fresh JSON report path')
    report = dict(passed=False,fixtures=FILES)
    try:
        main(args,report)
        report['passed'] = True
    finally:
        args.output.write_text(json.dumps(report,indent=2)+'\n')
