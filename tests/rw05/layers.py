"""Exercise terrain annotations and Decor through the two visible editor menus."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy
from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parent
browser = runpy.run_path(str(HERE.parent/'rco08/browser.py'))
require = browser['require']
old_trails = runpy.run_path(str(HERE.parent/'rco04/browser.py'))['OLD_TRAILS']
TRAILS_HASH = '0115b846353a31883495692d5e6eb20bd9a050fbce730ae996cc2fb595773f03'
HILL = dict(x=226, y=-189, zoom=7.5)
TOWN = dict(x=176, y=42, zoom=15)
# Generated parcel decoration and independent cart from the Old Trails fixture.
SHRUB = (170.22465785261653,34.880403769904206)
CART = (167.12681891520913,53.48253560991894)


def check(page, row, folder, baseline):
    ui = lambda key: page.locator('#nw-'+key)
    canvas = ui('map')
    card = ui('yard-card')
    frames = row['frames'] = {}
    row['poses'] = dict(hill=HILL, town=TOWN)
    page.set_default_timeout(15000)
    page.mouse.move(4,4)

    def save():
        with page.expect_download() as event:
            ui('save').evaluate('b => b.click()')
        return json.loads(event.value.path().read_bytes())

    def open_map(doc, pose):
        doc['workspace'] = dict(schemaVersion=2,view=dict(camera=pose,fitOnLoad=False))
        ui('open').set_input_files(dict(name='View.mappo.json',mimeType='application/json',
                                        buffer=json.dumps(doc,separators=(',',':')).encode()))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")',timeout=60000)
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'])
        page.mouse.move(4,4)

    def frame(key, picture=False):
        page.mouse.move(4,4)
        page.wait_for_function('!document.querySelector(".nw-camera-layer,.nw-pan-ink,.nav-drag")')
        # The motion canvas can outlive the transient drag overlay.
        page.wait_for_function("""document.querySelector('#nw-map').dataset.rwMotion!=='true'""")
        data = frames[key] = canvas.evaluate(browser['FRAME'])
        if picture:
            data['png'] = sha256(page.screenshot(path=folder/(key+'.png'))).hexdigest()
        print(key,data['rgba'][:12],flush=True)
        return data['rgba']

    def relief():
        # The selected crop contains three cliff lips, several pale elevation
        # badges and River 2. There are no cream buildings or text overlays.
        return canvas.evaluate("""c => {
            const px = c.getContext('2d').getImageData(352,96,1060,790).data;
            let labels=0,cliffs=0,river=0;
            for(let i=0;i<px.length;i+=4){
              const r=px[i],g=px[i+1],b=px[i+2];
              if(r>245 && g>239 && b>210) labels++;
              if(r>=70 && r<=155 && g<90 && b<60) cliffs++;
              if(g>r+20 && b>r+20) river++;
            }
            // Exclude badge text and contour ink from the exact cliff probe.
            const rim=c.getContext('2d').getImageData(657,650,40,78).data;
            let rimEarth=0;
            for(let i=0;i<rim.length;i+=4){
                if(rim[i]>=70 && rim[i]<=155 && rim[i+1]<90 && rim[i+2]<60) rimEarth++;
            }
            return {labels,cliffs,river,rimEarth}
        }""")

    def click_item(site, title=None):
        box = canvas.bounding_box()
        x = box['x'] + box['width']/2 + (site[0]-TOWN['x'])*TOWN['zoom']
        y = box['y'] + box['height']/2 - (site[1]-TOWN['y'])*TOWN['zoom']
        page.mouse.click(x,y)
        if title:
            expect(card).to_be_visible()
            expect(page.locator('#yard-title')).to_have_text(title)
            card.locator('[data-action=close]').click()
        else:
            page.evaluate(browser['CAMERA']['RAF'])
            expect(card).to_be_hidden()
            page.keyboard.press('Escape')
        page.mouse.move(4,4)

    def zoom_cycle(key, original):
        ui('zoom-in').click()
        require(frame(key+'-in') != original,'No zoom change')
        ui('zoom-out').click()
        require(frame(key+'-back') == original,'Stale view after zoom reversal')

    def count(kind):
        row = page.locator('.layer-row',has=ui('layer-eye-'+kind))
        return int(row.locator('small').text_content().replace(',',''))

    hill = save()
    require(hill['project']['world']['name']=='High Pass','Missing High Pass starter')
    hill['project']['world']['name'] = 'High Pass · River 2'
    open_map(hill, HILL)
    ui('view-display').click()
    bands = ui('display-elevation-bands')
    expect(bands).to_be_checked()
    original = frame('bands-on',True)
    on = row['withBands'] = relief()
    bands.uncheck()
    disabled = frame('bands-off',True)
    off = row['withoutBands'] = relief()
    require(original!=disabled,'No effect from elevation switch')
    require(on['labels']>3000 and on['cliffs']>15000 and on['river']>20000,'Unexpected High Pass crop')
    require(off['labels']<100 and off['river']>20000,'Height badges remained or water disappeared')
    if baseline:
        require(off['cliffs']<100,'Unexpected legacy cliff visibility')
    else:
        require(on['rimEarth']==off['rimEarth']>500 and off['cliffs']>15000,'Cliff shading disappeared')
    require(ui('layer-terrainBand').is_checked()==(not baseline),'Unexpected Terrain visibility')
    if not baseline:
        ui('display-close').click()
        zoom_cycle('bands',disabled)
        ui('view-display').click()
    bands.check()
    require(frame('bands-restored')==original,'Failed to restore contours')
    ui('display-close').click()
    ui('view-layers').click()
    ui('layer-eye-terrainBand').click()
    removed = frame('terrain-hidden')
    require((removed==disabled)==baseline,'Terrain and elevation switch not independent')
    ui('layer-eye-terrainBand').click()
    ui('layers-close').click()
    require(save()['project']==hill['project'],'Terrain changed')

    raw = old_trails.read_bytes()
    require(sha256(raw).hexdigest()==TRAILS_HASH,'Wrong Old Trails fixture')
    town = json.loads(raw)
    open_map(town,TOWN)
    if not baseline:
        # Opening a scatter-era map plants its trees before any layer actions.
        admitted = save()
        for k in ('project','palette'):
            require(admitted.get(k) == town.get(k), 'Tree placement changed ' + k)
        before = dict(town['canvas'])
        after = dict(admitted['canvas'])
        plants = after.pop('decorations')
        existing = before.pop('decorations', [])
        require(after == before and plants[:len(existing)] == existing, 'Canvas changes beyond trees')
        new = plants[len(existing):]
        require(new and all(r['kind'] in ('oak', 'spruce', 'shrub') for r in new), 'Unexpected new decorations')
        require(not any(v['appearance'].get('key') in ('oak','pine','shrub')
                    for source in admitted.get('scatter',{}).get('sources',[])
                    for v in source['variants']), 'Tree scatter survived admission')
        row['plantedTrees'] = sum(r['kind']!='shrub' for r in new)
        row['plantedShrubs'] = len(new)-row['plantedTrees']
        require(sum(r['kind']!='shrub' for r in new[:106])==84 and row['plantedShrubs']>=22, 'Wrong forest composition')
        require(len({(r['x'],r['y']) for r in new})==len(new), 'Duplicate plant positions')
        town = admitted
    click_item(SHRUB,'Shrub')
    click_item(CART,'Farm cart')
    ui('view-layers').click()
    both = frame('all',True)
    decor = ui('layer-eye-decor')
    parcel = ui('layer-eye-parcel')
    if not baseline:
        counts = row['counts'] = dict(parcel=count('parcel'),decor=count('decor'))
        require(counts['parcel']==96 and counts['decor']>=338,'Incorrect parcel or decoration count')
    parcel.click()
    hidden = frame('parcels-off',True)
    require(hidden!=both,'Parcel surfaces unchanged')
    ui('layers-close').click()
    click_item(SHRUB,None if baseline else 'Shrub')
    click_item(CART,None if baseline else 'Farm cart')
    if baseline:
        expect(decor).to_have_count(0)
        return
    ui('view-layers').click()
    ui('layer-isolate-decor').click()
    expect(ui('layer-restore')).to_be_visible()
    solo = frame('decor-solo')
    require(solo not in (hidden,both),'Isolation did not change rendering')
    ui('layers-close').click()
    click_item(SHRUB,'Shrub')
    click_item(CART,'Farm cart')
    ui('layer-restore').click()
    require(frame('restored-hidden')==hidden,'Restore lost prior visibility')
    ui('view-layers').click()
    ui('layers-show').click()
    require(frame('shown')==both,'Show all changed map')
    ui('layer-lock-parcel').click()
    ui('layers-close').click()
    click_item(SHRUB,'Shrub')
    ui('view-layers').click()
    ui('layers-unlock').click()
    decor.click()
    no_decor = frame('decor-off',True)
    require(no_decor not in (both,hidden,solo),'Decor toggle coupled to parcels')
    require(counts==dict(parcel=count('parcel'),decor=count('decor')),'Changing visibility changed counts')
    ui('layers-close').click()
    zoom_cycle('decor',no_decor)
    click_item(SHRUB)
    click_item(CART)
    ui('view-layers').click()
    ui('layers-show').click()
    ui('layer-lock-decor').click()
    ui('layers-close').click()
    click_item(SHRUB)
    click_item(CART)
    ui('view-layers').click()
    ui('layers-unlock').click()
    ui('layer-isolate-parcel').click()
    ui('layers-close').click()
    click_item(SHRUB)
    ui('layer-restore').click()
    click_item(CART,'Farm cart')
    click_item(SHRUB,'Shrub')
    final = save()
    for k in ('project','canvas','palette','scatter'):
        require(final.get(k)==town.get(k),'Layer action changed '+k)
    row['layerChecksPassed']=True


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--rw04',action='store_true',help='Reproduce behavior on the archived preview')
    args = parser.parse_args()
    checkpoint = HERE.parent/'rw04' if args.rw04 else HERE.parent/'rdg06b'
    pin = json.loads((checkpoint/'reference.json').read_bytes())['sha256']
    args.output.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw:
        app = browser['launch'](pw,args.engine)
        try:
            report = browser['visit'](app,args.engine,args.html,pin,
                                      lambda page,row:check(page,row,args.output,args.rw04))
        finally:
            app.close()
    (args.output/'layers.json').write_text(json.dumps(report,indent=2)+'\n')
    print('PASS layer controls',args.engine)
