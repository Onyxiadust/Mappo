"""Read the High Pass elevation probe on the same contour pixels that cross River 2."""
import argparse
from pathlib import Path
import json
import runpy
from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parent
browser = runpy.run_path(str(HERE.parent/'rco08/browser.py'))
require = browser['require']
# World positions sampled inside the channel, clear of all three cliff lips.
SITES = [(226.90,-192.39,14), (235.05,-190.09,13), (244.98,-186.10,8),
         (253.67,-182.33,7), (270.90,-174.58,2), (284.93,-171.55,1)]
POSE = dict(x=249, y=-189, zoom=8.25)


def check(page, report, archived=False):
    ui = lambda name: page.locator('#nw-'+name)
    page.mouse.move(4, 4)
    with page.expect_download() as download:
        ui('save').evaluate('b => b.click()')
    doc = json.loads(download.value.path().read_bytes())
    world = doc['project']['world']
    require(world['name']=='High Pass', 'Wrong starter project')
    bodies = [a['payload']['waterKind'] for a in world['entities'] if a['kind']=='waterBody']
    require(bodies.count('river')==3 and bodies.count('lake')==2, 'Starter water geometry changed')
    doc['workspace'] = dict(schemaVersion=2,view=dict(camera=POSE,fitOnLoad=False))
    world['name'] = 'High Pass river check'
    ui('open').set_input_files(dict(name='High Pass.mappo.json',mimeType='application/json',
                                    buffer=json.dumps(doc,separators=(',',':')).encode()))
    page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
    if ui('replace-discard').is_visible():
        ui('replace-discard').click()
    expect(ui('map-name')).to_have_text(world['name'])
    canvas = ui('map')
    if not archived:
        expect(page.locator('#rel10d-tour')).to_be_hidden()
        ui('settings').click()
        ui('show-tour').check()
        page.keyboard.press('Escape')
        expect(page.locator('#rel10d-tour')).to_be_visible()
        page.mouse.move(4,4)
    button = page.locator('#rel10d-tour button',has_text='Contours')
    expect(button).to_have_text('Contours on')
    size = canvas.bounding_box()
    points = [[size['width']/2+(x-POSE['x'])*POSE['zoom'],
               size['height']/2-(y-POSE['y'])*POSE['zoom']] for x,y,_ in SITES]
    def sample():
        return canvas.evaluate("""(c,pts) => {
          const ctx=c.getContext('2d');
          return pts.map(([x,y])=>Array.from(ctx.getImageData(Math.floor(x)-3,
              Math.floor(y)-3,7,7).data));
        }""",points)
    on = sample()
    button.evaluate('b => b.click()')
    expect(button).to_have_text('Contours off')
    off = sample()
    button.evaluate('b => b.click()')
    expect(button).to_have_text('Contours on')
    require(sample()==on,'Contour toggle changed underlying artwork')
    readings = report['crossings'] = []
    for (x,y,level), (u,v), a, b in zip(SITES, points, on, off):
        require(all(g>r+20 and blue>r+20 for r,g,blue in zip(b[::4],b[1::4],b[2::4])),
                'Expected water beneath contour at '+str(level))
        changed = sum(max(abs(a[i+j]-b[i+j]) for j in range(3))>1 for i in range(0,len(a),4))
        require(changed>=4, 'Missing contour across water at '+str(level))
        page.mouse.move(size['x']+u,size['y']+v)
        text = page.locator('#rel10d-tour output').text_content()
        print(level, text, changed, flush=True)
        require(text.startswith('Ground ') and abs(float(text.split()[1])-level)<.08,
                'Wrong absolute elevation at '+str(level)+' m')
        readings.append(dict(x=x,y=y,level=level,readout=text,changedPixels=changed))
    require(page.evaluate('Mappo.world.getSnapshot().project')==doc['project'],'Water or terrain changed')
    report['toggleRestored'] = True


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--rw03', action='store_true', help='Check the archived RW-03 preview')
    args = parser.parse_args()
    checkpoint = HERE if args.rw03 else HERE.parent/'rdg06b'
    pin = json.loads((checkpoint/'reference.json').read_bytes())['sha256']
    with sync_playwright() as pw:
        app = browser['launch'](pw,args.engine)
        try:
            report = browser['visit'](app,args.engine,args.html,pin,
                                      lambda page,row:check(page,row,args.rw03))
        finally:
            app.close()
    with args.output.open('x') as out:
        json.dump(report,out,indent=2)
    print('PASS river crossings',args.engine)
