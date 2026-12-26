"""Use the unmodified offline editor to exercise drawn, placed and generated decorations."""
import argparse
from hashlib import sha256
import json
import math
import os
from pathlib import Path
import re
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect

TESTS = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(TESTS/'rco02/browser.py'))
require = common['require']
OLD_TRAILS = TESTS/'rrs/fixtures/Old-Trails-RDA-12J.mappo.json'
OWNER = 'e:40a550eb0b31e5d55c277b3cf084db28:139'


def digest(obj):
    return sha256(json.dumps(obj,sort_keys=True,separators=(',',':')).encode()).hexdigest()


def workspace(x, y):
    return dict(schemaVersion=2,view=dict(camera=dict(x=x,y=y,zoom=20),fitOnLoad=False))


def clearing():
    # The same small physical scene used for RCO-03. Density zero must permit manual additions.
    doc = runpy.run_path(str(TESTS/'rco03/browser.py'))['fixture']()
    doc['canvas'] = dict(format='mappo-canvas-state',formatVersion=1,
                         requiredDomains=['mappo.canvas-appearance/1'],defaults={},regions=[],
                         objects=[],decorationDensity=0)
    doc['requiredDomains'].insert(0,'mappo.canvas-appearance/1')
    doc['workspace'] = workspace(0,0)
    return json.dumps(doc).encode()


def exercise(page, report):
    def ui(key):
        return page.locator('#nw-'+key)

    card = ui('yard-card')
    rotate = card.locator('[aria-label=Rotation]')
    pixels = report['pixels'] = {}
    states = report['states'] = {}
    keys = ('project','canvas','palette','scatter','workspace')

    def settle():
        page.evaluate("""async () => { for(let i=0;i<4;i++) await new Promise(requestAnimationFrame); }""")
        require(not report['errors'],str(report['errors']))

    def open_map(data):
        name = json.loads(data)['project']['world']['name']
        print('Opening',name)
        ui('open').set_input_files(dict(name='Test.mappo.json',mimeType='application/json',buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        settle()
        expect(ui('map-name')).to_have_text(name)

    def pos(x, y):
        box=ui('map').bounding_box()
        return round(box['x']+box['width']/2+x*20),round(box['y']+box['height']/2-y*20)

    def capture(label):
        expect(card).to_be_hidden()
        page.mouse.move(6,6)
        settle()
        pixels[label] = ui('map').evaluate("""async canvas => {
          const data = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          const digest = await crypto.subtle.digest('SHA-256',data);
          return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
        }""")
        print('Capture',label,pixels[label][:10],flush=True)

    def save(label, base, same=None):
        with page.expect_download() as event:
            ui('save').click()
        data = event.value.path().read_bytes()
        result = json.loads(data)
        for k in keys:
            if k!='canvas' or same:
                require(result.get(k)==(same or base).get(k),label+' changed '+k)
        states[label] = {k:digest(result.get(k)) for k in keys}
        return data,result

    def close():
        card.locator('[data-action=close]').click()
        expect(card).to_be_hidden()

    def drag(before, after):
        page.mouse.move(*before)
        page.mouse.down()
        page.mouse.move(*after,steps=4)
        page.mouse.up()
        expect(card).to_be_visible()

    def add(text,kind):
        ui('add').click()
        ui('add-decorations').click()
        if not report.get('menu'):
            page.locator('.decor-grid.home button').first.click()
            picker=ui('decor-category')
            cats=picker.locator('option').evaluate_all('opts=>opts.map(o=>o.value)')
            menu={}
            for cat in cats:
                if not cat:continue
                picker.select_option(cat)
                menu[cat]=page.locator('.decor-grid .decor-use').evaluate_all("""async tiles=>Promise.all(tiles.map(async t=>{
                  const c=t.querySelector('canvas');
                  const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                  if(!bytes.some((v,i)=>i%4===3&&v)) throw Error('Empty thumbnail '+t.id);
                  const hash=await crypto.subtle.digest('SHA-256',bytes);
                  const rgba=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
                  return {kind:t.id.replace('nw-decor-',''),name:t.textContent,rgba};
                }))""")
            print('categories',cats,{k:len(v) for k,v in menu.items()})
            all_ids=[tile['kind'] for items in menu.values() for tile in items]
            require(len(all_ids)==len(set(all_ids))==159,'Add menu coverage')
            report['menu']=menu
        ui('decor-search').fill(text)
        ui('decor-'+kind).click()

    # Place and edit an independent item. Check each saved state without relying on an active card.
    initial=clearing()
    base=json.loads(initial)
    open_map(initial)
    capture('empty')
    save('empty',base,base)
    add('bench','bench')
    page.mouse.click(*pos(-7,2))
    expect(card).to_be_visible()
    close()
    capture('added')
    _,added=save('added',base)
    row,=added['canvas']['decorations']
    require(row['kind']=='bench' and row['turn']==0 and added['canvas']['landscapeEdited'],'Independent bench')
    require(added['canvas']==dict(base['canvas'],decorations=[row],landscapeEdited=True),'Other canvas settings changed')
    drag(pos(-7,2),pos(-4,0))
    close()
    capture('moved')
    _,moved=save('moved',base)
    current,=moved['canvas']['decorations']
    require(current==dict(row,x=row['x']+3,y=row['y']-2),'Drag changed unrelated fields')
    page.mouse.click(*pos(-4,0))
    rotate.fill('61')
    expect(rotate).to_have_value('61')
    close()
    capture('rotated')
    _,rotated=save('rotated',base)
    require(rotated['canvas']['decorations']==[dict(current,turn=61)],'Incorrect rotation')
    require(len(set(pixels.values()))==4,'Bench rendering did not change')

    # A three-vertex line exercises the Draw command separately from single-click placement.
    add('split rail','rail')
    for point in [(1,5),(7,4),(5,-3)]:
        page.mouse.click(*pos(*point))
    page.keyboard.press('Enter')
    expect(card).to_be_visible()
    close()
    capture('drawn')
    data,drawn=save('drawn',base)
    bench,line=drawn['canvas']['decorations']
    require(bench==dict(current,turn=61) and line['kind']=='rail' and len(line['points'])==3,'Line draw')
    require(line['turn']==0 and line['scale']==1 and not line['closed'],'Unexpected rail transform')
    for p,(x,y) in zip(line['points'],[(1,5),(7,4),(5,-3)]):
        require(math.isclose(line['x']+p['x'],row['x']+7+x) and math.isclose(line['y']+p['y'],row['y']-2+y),
                'Drawn line does not match pointer positions')
    require(pixels['drawn']!=pixels['rotated'],'Invisible line')
    report['manual'] = dict(bench=bench,line=line)
    page.mouse.click(*pos(-4,0))
    card.locator('[data-action=delete]').click()
    capture('deleted')
    _,deleted=save('deleted',base)
    require(deleted['canvas']['decorations']==[line] and pixels['deleted']!=pixels['drawn'],'Delete')
    for action,expected,label,key in [('undo',drawn,'drawn','undoDelete'),('redo',deleted,'deleted','redoDelete'),
                                      ('undo',drawn,'drawn','undoAgain')]:
        ui(action).click()
        capture(key)
        save(key,base,expected)
        require(pixels[key]==pixels[label],action+' changed appearance')
    open_map(initial)
    capture('cleared')
    save('cleared',base,base)
    require(pixels['cleared']==pixels['empty'],'Unexpected decorations at density zero')
    open_map(data)
    capture('manualReload')
    save('manualReload',base,drawn)
    require(pixels['manualReload']==pixels['drawn'],'Reopened decorations differ')

    # Only the startup camera is set in the real example. Both selected rows start unsaved.
    raw=OLD_TRAILS.read_bytes()
    require(sha256(raw).hexdigest()=='0115b846353a31883495692d5e6eb20bd9a050fbce730ae996cc2fb595773f03','Old Trails changed')
    report['fixtures']=dict(oldTrails=sha256(raw).hexdigest(),clearing=sha256(initial).hexdigest())
    source=json.loads(raw)
    source['workspace']=workspace(168,44)
    open_map(json.dumps(source,separators=(',',':')).encode())
    capture('auto')
    save('auto',source,source)
    shrub=pos(170.22465785261653-168,34.880403769904206-44)
    page.mouse.click(*shrub)
    expect(page.locator('#yard-title')).to_have_text('Shrub')
    card.locator('[data-action=delete]').click()
    capture('erased')
    _,erased=save('erased',source)
    objects=erased['canvas']['objects']
    override=dict(targetId=OWNER,settings=dict(yard=[]))
    require([o for o in objects if o['targetId']==OWNER]==[override],'Missing explicit empty yard')
    require([o for o in objects if o['targetId']!=OWNER]==source['canvas']['objects'],'Unrelated yard changed')
    require('decorations' not in erased['canvas'] and pixels['auto']!=pixels['erased'],'Generated parcel erasure')
    ui('undo').click()
    capture('restored')
    save('restored',source,source)
    require(pixels['restored']==pixels['auto'],'Generated shrub did not return')
    ui('redo').click()
    capture('reErased')
    save('reErased',source,erased)
    require(pixels['reErased']==pixels['erased'],'Erasure not replayed')
    cart=pos(167.12681891520913-168,53.48253560991894-44)
    drag(cart,(cart[0]+40,cart[1]-20))
    expect(page.locator('#yard-title')).to_have_text('Farm cart')
    close()
    capture('cartMoved')
    final_data,final=save('cartMoved',source)
    rows=final['canvas']['decorations']
    require(final['canvas']['objects']==objects and final['canvas']['landscapeEdited'],'Authored yard changed')
    expected_cart = dict(kind='farmwagon',x=169.12681891520913,y=54.48253560991894,
                         variant=3,size=3.96,turn=-45.58874568273984,scale=0.78,points=[])
    require(len(rows)==338 and rows[42]==expected_cart,'Independent generated row not moved')
    require(pixels['cartMoved']!=pixels['reErased'],'Cart position unchanged')
    open_map(initial)
    open_map(final_data)
    save('autoReload',source,final)
    capture('autoReload')
    require(pixels['autoReload']==pixels['cartMoved'],'Generated edits changed after reopening')
    report['generated']=dict(parcel=OWNER,independent=len(rows),moved=rows[42])


def run(args, report):
    data = args.html.read_bytes()
    report.update(sha256=sha256(data).hexdigest(),bytes=len(data),browser=args.browser)
    require(report['sha256']==args.sha256,'Wrong candidate')
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>',data.decode(),re.I|re.S)
    require(len(scripts)==1,'Expected one inline script')
    expected = sha256(scripts[0].replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        path = Path(folder).resolve()/'decorations.html'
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
        setup = dict(omitPlacement=False,landSeed=None)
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
    print('PASS',args.browser,report['version'],'one offline mount, decoration lifecycle, history, parcel erasure and reload')
