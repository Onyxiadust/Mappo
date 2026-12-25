"""Exercise a signed valley and nearby water in the unmodified offline editor."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright, expect

HERE=Path(__file__).resolve().parent
loaded=runpy.run_path(str(HERE.parent/'rw06/loaded.py'))
browser=loaded['browser']
require=browser['require']
trails=loaded['trails']
POSE=dict(x=-172,y=-55,zoom=3.3)


def valley():
    # Keep the archived valley geometry, raised islands and nearby lake.
    # Give its long north/south terrace a negative step in a private test copy.
    raw=trails['old_trails'].read_bytes()
    require(sha256(raw).hexdigest()==trails['TRAILS_HASH'],'Wrong Old Trails file')
    doc=json.loads(raw)
    edits={1:1000,4:1000,6:1000,10:-8000,13:1000,15:1000,16:1000,17:1000}
    for e in doc['project']['world']['entities']:
        if e['kind']!='terrainBand':continue
        ordinal=int(e['id'].split(':')[-1])
        if ordinal in edits:
            require(e['payload']['deltaMm']==4000,'Unexpected source terrace')
            e['payload']['deltaMm']=edits.pop(ordinal)
    require(not edits,'Missing fixture terrain')
    # Roads and ramps refer to the original survey. Use the terrain and
    # lake as a standalone project with no unrelated references.
    world=doc['project']['world']
    keep={1,4,6,10,13,15,16,17,24,28}
    world['entities']=[e for e in world['entities'] if int(e['id'].split(':')[-1]) in keep]
    world['relations']=[]
    world['name']='Old Trails · Valley study'
    doc=loaded['authored']()
    doc['requiredDomains']=['mappo.waters/1','mappo.terrain/1']
    doc['project']['world']=world
    doc['workspace']=dict(schemaVersion=2,view=dict(camera=POSE,fitOnLoad=False))
    return doc


def check(page,row,out,baseline):
    ui=lambda key:page.locator('#nw-'+key)
    canvas=ui('map')
    bands=ui('display-elevation-bands')
    doc=valley()
    source=json.dumps(doc,separators=(',',':')).encode()
    row.update(camera=POSE,fixture=sha256(source).hexdigest(),frames={})
    page.mouse.move(4,4)
    page.evaluate('window.contourLabels.length=0')
    ui('open').set_input_files(dict(name='Valley.mappo.json',mimeType='application/json',buffer=source))
    page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
    if ui('replace-discard').is_visible():ui('replace-discard').click()
    expect(ui('map-name')).to_have_text(doc['project']['world']['name'],timeout=23000)
    require(page.evaluate('Mappo.world.getSnapshot().project')==doc['project'],'Wrong terrain loaded')
    expect(bands).to_be_checked()
    def frame(key,capture=True):
        page.mouse.move(4,4)
        page.wait_for_function('!document.querySelector(".nw-camera-layer,.nw-pan-ink,.nav-drag")')
        data=canvas.evaluate(browser['FRAME'])
        if capture:
            pic=page.screenshot(path=out/(key+'.png'))
            data['png']=sha256(pic).hexdigest()
        row['frames'][key]=data
        return data['rgba']

    original=frame('valley')
    row['visible']=canvas.evaluate(loaded['SAMPLE'],'ref')
    print('Loaded valley',row['visible'],flush=True)
    ui('zoom-in').click()
    require(frame('detail')!=original,'No zoom')
    ui('zoom-out').click()
    require(frame('return',False)==original,'Return changed valley')
    ui('view-display').click()
    bands.uncheck()
    ui('display-close').click()
    require(frame('plain')!=original,'Missing contour visibility change')
    row['difference']=canvas.evaluate(loaded['SAMPLE'],'diff')
    print('Contour delta',row['difference'],flush=True)
    expect(ui('layer-terrainBand')).to_be_checked()
    ui('view-display').click()
    bands.check()
    ui('display-close').click()
    require(frame('restored',False)==original,'Display switch changed valley')
    with page.expect_download() as event:ui('save').evaluate('b=>b.click()')
    saved=json.loads(event.value.path().read_bytes())
    require(saved['project']==doc['project'],'Display changed project')
    row['unchangedProject']=True
    require({'-5 m','-4 m'}<=set(row['visible']['labels']),'Missing signed valley height')
    # Probe the interior, the shaded north bank, untouched high ground
    # and actual lake water, well away from text, roads and the controls.
    boxes=dict(floor=(505,420,578,452),bank=(595,170,620,179),lake=(1120,148,1220,211),
               meadow=(1080,560,1220,691),island=(561,225,621,251))
    probes=row['probes']={}
    image=Image.open(out/'valley.png').convert('RGB')
    for name,box in boxes.items():
        rect=image.crop(box)
        probes[name]=dict(box=box,mean=ImageStat.Stat(rect).mean,hash=sha256(rect.tobytes()).hexdigest())
    r,g,b=probes['lake']['mean']
    require(b>g>r+30,'Water should remain blue')
    for name in ('floor','bank'):
        r,g,b=probes[name]['mean']
        require((r<b<g) if baseline else (r>b+12 and g>b+8),'Unexpected valley colours on '+name)
    print('Measured colours',[(k,tuple(map(round,v['mean']))) for k,v in probes.items()],flush=True)
    require(row['difference']['dark']>1500 and row['difference']['bright']>250,'Missing annotations')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--rw06',action='store_true')
    args=parser.parse_args()
    checkpoint=HERE.parent/'rw06' if args.rw06 else HERE.parent/'rdg06b'
    pin=json.loads((checkpoint/'reference.json').read_bytes())['sha256']
    args.output.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw:
        app=browser['launch'](pw,args.engine)
        try:
            report=browser['visit'](app,args.engine,args.html,pin,
                lambda page,row:check(page,row,args.output,args.rw06),loaded['OBSERVE'])
        finally:
            app.close()
    (args.output/'valleys.json').write_text(json.dumps(report,indent=2)+'\n')
    print('PASS valley',args.engine)
