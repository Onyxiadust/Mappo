"""Read visible contour pixels and metre labels in the offline editor before and after a file load."""
import argparse
from hashlib import sha256
import json
from math import sqrt
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright, expect

HERE=Path(__file__).resolve().parent
browser=runpy.run_path(str(HERE.parent/'rco08/browser.py'))
require=browser['require']
trails=runpy.run_path(str(HERE.parent/'rw05/layers.py'))
authored=runpy.run_path(str(HERE.parent/'rco03/browser.py'))['fixture']
POSE=dict(x=-196,y=-47,zoom=4.5)
OBSERVE=r"""
window.contourLabels=[];
const emit=CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText=function(text,...args){
 if(/^-?[\d.,]+\s*m(?:$|\s)/.test(String(text)))window.contourLabels.push(String(text));
 return emit.call(this,text,...args);
};
"""
SAMPLE="""(c,mode)=>{
 const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 const out={labels:[...new Set(window.contourLabels)],cliffs:0,changed:0,bright:0,dark:0};
 window.contourLabels=[];
 const ref=mode==='ref'?null:window.onSample;
 for(let i=0;i<a.length;i+=4){
   if(a[i]>=70&&a[i]<=155&&a[i+1]<90&&a[i+2]<60)out.cliffs++;
   if(ref){
     const delta=ref[i+1]-a[i+1];
     if(Math.abs(delta)>2)out.changed++;
     if(delta>18&&ref[i]>235&&ref[i+1]>226&&ref[i+2]>190)out.bright++;
     if(delta<-6)out.dark++;
   }
 }
 if(mode==='ref')window.onSample=a;
 return out;
}"""

def check(page,report,folder,baseline):
    ui=lambda key:page.locator('#nw-'+key)
    canvas=ui('map')
    bands=ui('display-elevation-bands')
    scenes=report['views']={}
    page.mouse.move(4,4)
    def save():
        with page.expect_download() as event:
            ui('save').evaluate('b=>b.click()')
        return json.loads(event.value.path().read_bytes())

    def load(doc,pose=None):
        page.evaluate('window.contourLabels.length=0')
        if pose:doc['workspace']=dict(schemaVersion=2,view=dict(camera=pose,fitOnLoad=False))
        ui('open').set_input_files(dict(name='Terrain.mappo.json',mimeType='application/json',
                                  buffer=json.dumps(doc,separators=(',',':')).encode()))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(doc['project']['world']['name'])
        page.mouse.move(4,4)
        require(page.evaluate('Mappo.world.getSnapshot().project')==doc['project'],'Wrong terrain loaded')

    def frame(key,picture=False):
        page.mouse.move(4,4)
        page.wait_for_function('!document.querySelector(".nw-camera-layer,.nw-pan-ink,.nav-drag")')
        # The motion canvas can outlive the transient drag overlay.
        page.wait_for_function("""document.querySelector('#nw-map').dataset.rwMotion!=='true'""")
        data=canvas.evaluate(browser['FRAME'])
        if picture:
            data['png']=sha256(page.screenshot(path=folder/(key+'.png'))).hexdigest()
        return data

    def pair(name,show=True):
        ui('view-display').click()
        expect(bands).to_be_checked()
        data=scenes[name]={}
        on=data['on']=frame(name+'-on',show)
        ref=data['visible']=canvas.evaluate(SAMPLE,'ref')
        bands.uncheck()
        off=data['off']=frame(name+'-off',show)
        diff=data['difference']=canvas.evaluate(SAMPLE,'diff')
        print(name,'enabled',on['rgba'][:12],'disabled',off['rgba'][:12],ref['labels'][:12],diff,flush=True)
        require(ui('layer-terrainBand').is_checked(),'Elevation annotations hid Terrain')
        if baseline and name=='generated':
            require(on['rgba']==off['rgba'] and not ref['labels'],'Legacy issue not reproduced')
        else:
            require(on['rgba']!=off['rgba'],'Missing annotation pixels in '+name)
            # Reused layers may contain ready-made labels without new text calls.
            # On fresh file loads, also check the observed label contents.
            if name not in ('zoomed','panned'):
                require(ref['labels'],'Missing metre labels in '+name)
            if name!='slope':
                require(diff['cliffs']>1000,'Missing terrace artwork in '+name)
            if name=='slope':
                # The right edge joins (50,-25) to (45,25). Along its outward
                # normal the height falls continuously from 12 m down to 0.
                # Independently invert the documented cubic slope profile.
                width=60*(1-.91*.35)**1.45+1
                sites=[]
                for metre in range(1,12):
                    low,high=0.,1.
                    for _ in range(40):
                        u=(low+high)/2
                        if 12*(1-3*u*u+2*u*u*u)>metre:low=u
                        else:high=u
                    k=width*u/sqrt(101)
                    sites.append((on['width']/2+(47.5+10*k)*5.4,on['height']/2-k*5.4))
                strokes=data['strokes']=canvas.evaluate('''(c,pts)=>{
                  const rgb=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                  return pts.map(([a,b])=>{
                    let changed=0;
                    for(let y=Math.floor(b)-2;y<=Math.floor(b)+2;y++)
                      for(let x=Math.floor(a)-2;x<=Math.floor(a)+2;x++){
                       const i=4*(y*c.width+x)+1;
                       if(Math.abs(rgb[i]-window.onSample[i])>3)changed++;
                      }
                    return changed;
                  });
                }''',sites)
                print('slope pixels at 1 through 11 m',strokes,flush=True)
                require((not any(strokes)) if baseline else all(strokes),'Missing or shifted slope contours')
            if name in ('startup','reopened'):
                require(diff['bright']>2800 and diff['dark']>6000,'Missing High Pass pixels')
            if name=='authored':
                require(any(t.startswith('12 m') for t in ref['labels']),'Wrong 12 m authored elevation')
            if name=='generated':
                heights={int(t.split()[0]) for t in ref['labels'] if t.split()[0].isdigit()}
                require(len(heights & {4,8,12,16,20,24})>=2,'Missing generated terrace heights')
            if name in ('generated','zoomed','panned'):
                require(diff['dark']>1200 and diff['bright']>250,'Missing contour ink or light badges')
        bands.check()
        require(frame('restored')['rgba']==on['rgba'],'Restoring annotations changed the map')
        ui('display-close').click()
        return data

    high=save()
    require(high['project']['world']['name']=='High Pass','Wrong starter fixture')
    pair('startup',False)
    high['project']['world']['name']='High Pass · Reopened'
    load(high, trails['HILL'])
    pair('reopened')
    raw=trails['old_trails'].read_bytes()
    require(sha256(raw).hexdigest()==trails['TRAILS_HASH'],'Wrong Old Trails bytes')
    town=json.loads(raw)
    report['camera']=POSE
    load(town,POSE)
    generated=pair('generated')
    if not baseline:
        # Exercise the settled cache at two poses, then recheck after a physical drag.
        page.evaluate('window.contourLabels.length=0')
        ui('zoom-in').click()
        zoomed=pair('zoomed',False)
        require(zoomed['on']['rgba']!=generated['on']['rgba'],'Missing zoom')
        ui('zoom-out').click()
        require(frame('back')['rgba']==generated['on']['rgba'],'Stale zoomed view')
        page.evaluate('window.contourLabels.length=0')
        page.mouse.move(825,600)
        page.mouse.down(button='middle')
        page.mouse.move(690,600,steps=5)
        page.evaluate(browser['CAMERA']['RAF'])
        page.mouse.up(button='middle')
        page.wait_for_timeout(450)
        panned=pair('panned',False)
        require(panned['on']['rgba']!=generated['on']['rgba'],'Pan did not move')
        require(panned['difference']['changed']>1000,'Pan lost annotations')
    require(save()['project']==town['project'],'Display changed the loaded world')
    hill=authored()
    load(hill,dict(x=0,y=0,zoom=8))
    pair('authored')
    hill['project']['world']['name']='Copper hill · 35%'
    hill['project']['world']['entities'][0]['payload']['slopePercent']=35
    load(hill,dict(x=0,y=0,zoom=5.4))
    pair('slope')
    require(save()['project']==hill['project'],'Display changed authored terrain')
    report['legacyGeneratedIssue']=baseline

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--rw05',action='store_true')
    args=parser.parse_args()
    checkpoint=HERE.parent/'rw05' if args.rw05 else HERE.parent/'rdg06b'
    pin=json.loads((checkpoint/'reference.json').read_bytes())['sha256']
    args.output.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw:
        app=browser['launch'](pw,args.engine)
        try:
            report=browser['visit'](app,args.engine,args.html,pin,
                       lambda page,row:check(page,row,args.output,args.rw05), OBSERVE)
        finally:
            app.close()
    (args.output/'loaded.json').write_text(json.dumps(report,indent=2)+'\n')
    print('PASS loaded contours',args.engine)
