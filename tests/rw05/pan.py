"""Check the cached artwork after panning with the two display changes active."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from layers import browser, require, HERE, old_trails, TOWN, HILL

def check(page, report):
    def ui(name):
        return page.locator('#nw-'+name)

    def frame():
        page.mouse.move(4,4)
        page.evaluate(browser['CAMERA']['RAF'])
        page.wait_for_function('!document.querySelector(".nw-camera-layer,.nw-pan-ink,.nav-drag")')
        # The motion canvas can outlive the transient drag overlay.
        page.wait_for_function("""document.querySelector('#nw-map').dataset.rwMotion!=='true'""")
        return ui('map').evaluate(browser['FRAME'])['rgba']

    def drag(start, end):
        page.mouse.move(start,600)
        page.mouse.down(button='middle')
        page.mouse.move(end,600,steps=5)
        page.evaluate(browser['CAMERA']['RAF'])
        page.mouse.up(button='middle')
        page.wait_for_timeout(450)
        return frame()

    with page.expect_download() as event:
        ui('save').evaluate('b=>b.click()')
    high = json.loads(event.value.path().read_bytes())
    for name,doc,pose in [('bands',high,HILL),('parcels',json.loads(old_trails.read_bytes()),TOWN)]:
        if baseline and name=='bands':
            continue
        doc['workspace'] = dict(schemaVersion=2,view=dict(camera=pose,fitOnLoad=False))
        doc['project']['world']['name'] += ' · '+name
        ui('open').set_input_files(dict(name='Test.mappo.json',mimeType='application/json',
                                      buffer=json.dumps(doc).encode()))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")',timeout=60000)
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'])
        if name=='bands':
            ui('view-display').click()
            ui('display-elevation-bands').uncheck()
            ui('display-close').click()
        else:
            ui('view-layers').click()
            ui('layer-eye-parcel').click()
            ui('layers-close').click()
        start = frame()
        ui('map').evaluate('c=>{window.panStart=c.getContext("2d").getImageData(0,0,c.width,c.height).data}')
        shifted = drag(825,705)
        end = drag(705,825)
        report[name] = dict(start=start, shifted=shifted, end=end)
        print(name,start[:12],shifted[:12],end[:12],flush=True)
        require(start!=shifted,'Pan did not move')
        with page.expect_download() as event:
            ui('save').evaluate('b=>b.click()')
        camera=json.loads(event.value.path().read_bytes())['workspace']['view']['camera']
        require(camera==pose,'Reverse pan changed the camera')
        region = ui('map').evaluate("""c=>{
          const a=window.panStart,b=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
          const count={changed:0,integerCenter:0,max:0,cart:0,shrub:0,firstColumn:c.width,substantial:0};
          for(let i=0;i<a.length;i+=4){
            const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
            if(!delta)continue;
            const x=i/4%c.width,y=Math.floor(i/4/c.width);
            count.changed++;
            if(delta>8)count.substantial++;
            count.firstColumn=Math.min(count.firstColumn,x);
            count.max=Math.max(count.max,delta);
            if(x>=562&&x<604&&y>=266&&y<308)count.cart++;
            if(x>=617&&x<641&&y>=553&&y<577)count.shrub++;
            if(x>=384&&x<c.width-384)count.integerCenter++;
          }
          delete window.panStart;
          return count;
        }""")
        print('reverse pan',region,flush=True)
        report[name].update(camera=camera,pixelDelta=region)
        if name=='parcels':
            # Compare the entire center including both decoration sites. Edge
            # tiles can repaint at another raster origin on a cache miss.
            require(region['integerCenter']==region['cart']==region['shrub']==0,'Changed center or decorations')
            expect(ui('layer-parcel')).not_to_be_checked()
            continue
        require(start==end,'Elevation artwork changed on reverse pan')
        if name=='bands':
            expect(ui('tour-contours')).to_have_text('Contours off')
            ui('view-layers').click()
            ui('layer-eye-terrainBand').click()
            ui('layers-close').click()
            ui('view-display').click()
            ui('display-reset').click()
            expect(ui('display-elevation-bands')).to_be_checked()
            expect(ui('tour-contours')).to_have_text('Contours on')
            expect(ui('layer-terrainBand')).not_to_be_checked()
            ui('display-close').click()
            report['independentReset']=True

if __name__=='__main__':
    engine,html,output = sys.argv[1:4]
    baseline = sys.argv[4:]==['--rw04']
    checkpoint = HERE.parent/'rw04' if baseline else HERE.parent/'rdg06b'
    pin = json.loads((checkpoint/'reference.json').read_bytes())['sha256']
    with sync_playwright() as pw:
        app = browser['launch'](pw,engine)
        try:
            result=browser['visit'](app,engine,Path(html),pin,check)
        finally:
            app.close()
    with Path(output).open('x') as f:
        json.dump(result,f,indent=2)
    print('PASS pan checks',engine)
