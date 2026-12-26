"""Check the default camera and display when opening an untouched generated file first."""
from loaded import (HERE, SAMPLE, OBSERVE, browser, expect, json, Path, require,
                    sha256, sync_playwright, trails)
import sys
import runpy


def check(page,row):
    ui=lambda key:page.locator('#nw-'+key)
    canvas=ui('map')
    bands=ui('display-elevation-bands')
    original=trails['old_trails']
    require(sha256(original.read_bytes()).hexdigest()==trails['TRAILS_HASH'],'Wrong fixture')
    doc=json.loads(original.read_bytes())
    require('workspace' not in doc,'Expected automatic fit')
    page.mouse.move(4,4)
    page.evaluate('window.contourLabels.length=0')
    ui('open').set_input_files(original)
    page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
    if ui('replace-discard').is_visible():
        ui('replace-discard').click()
    expect(ui('map-name')).to_have_text(doc['project']['world']['name'])
    expect(bands).to_be_checked()
    expect(ui('layer-terrainBand')).to_be_checked()
    page.mouse.move(4,4)
    row['loaded']=canvas.evaluate(browser['FRAME'])
    row['autoFit']=canvas.evaluate(SAMPLE,'ref')
    row['zoom']=ui('zoom').text_content()
    ui('view-display').click()
    bands.uncheck()
    row['hidden']=canvas.evaluate(browser['FRAME'])
    row['delta']=canvas.evaluate(SAMPLE,'diff')
    bands.check()
    ui('display-close').click()
    page.mouse.move(4,4)
    row['restored']=canvas.evaluate(browser['FRAME'])
    print(row['zoom'],row['autoFit'],row['delta'],flush=True)
    require(row['loaded']==row['restored'] and row['hidden']!=row['loaded'],'Wrong visible frame')
    require(row['autoFit']['labels'] and row['delta']['bright']>50 and row['delta']['dark']>100,'Missing labels or contour strokes')
    require(page.evaluate('Mappo.world.getSnapshot().project')==doc['project'],'Project changed')


if __name__=='__main__':
    engine,html,out=sys.argv[1:]
    pin=runpy.run_path(str(HERE.parent/'current_preview.py'))['preview_pin']()
    with sync_playwright() as pw:
        app=browser['launch'](pw,engine)
        try:
            report=browser['visit'](app,engine,Path(html),pin,check,OBSERVE)
        finally:
            app.close()
    with Path(out).open('x') as dest:
        json.dump(report,dest,indent=2)
    print('PASS automatic fit and default annotations',engine)
