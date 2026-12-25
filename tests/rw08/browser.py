"""Check the live decoration library and its original thumbnails in one offline session."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parent
browser = runpy.run_path(str(HERE.parent/'rco08/browser.py'))
decor = runpy.run_path(str(HERE.parent/'rco04/browser.py'))
require = browser['require']

# Seed only the throwaway browser profile. The retired Everyday category
# should open Browse while per-item preferences survive. Random previews
# use style index 1, which is the original Apple tree thumbnail as well.
LEGACY = """
if (location.protocol==='file:') {
 localStorage.setItem('mappo.decor-library.1',JSON.stringify({
   category:'Everyday',favorites:['apple'],recent:['shrub'],choices:{apple:-1}
 }));
}
"""

TILES = """async nodes => Promise.all(nodes.map(async button => {
 const canvas=button.querySelector('canvas');
 const {width,height}=canvas;
 const rgba=canvas.getContext('2d').getImageData(0,0,width,height).data;
 if(!rgba.some((b,i)=>i%4===3&&b))throw Error('Blank icon '+button.id);
 const hash=await crypto.subtle.digest('SHA-256',rgba);
 const name=button.querySelector('span').textContent;
 return {kind:button.id.replace(/^nw-decor-/,''),name,width,height,
  rgba:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')};
}))"""

LAYOUT = """menu=>{
 const body=menu.querySelector('.decor-body'),grid=menu.querySelector('.decor-grid');
 const b=menu.getBoundingClientRect();
 const box=body.getBoundingClientRect();
 const errors=[];
 for (const btn of grid.querySelectorAll('button')) {
  const c=btn.getBoundingClientRect();
  if(c.left<box.left-1 || c.right>box.right+1 || btn.scrollWidth>btn.clientWidth+1)
   errors.push(btn.textContent);
 }
 return {errors, width:innerWidth,height:innerHeight,left:b.left,top:b.top,right:b.right,bottom:b.bottom,
    bodyHeight:body.clientHeight, contentHeight:body.scrollHeight,
    overflow:menu.scrollWidth-menu.clientWidth, columns:getComputedStyle(grid).gridTemplateColumns};
}"""


def inspect(page, row, target, baseline):
    ui=lambda key:page.locator('#nw-'+key)
    shot=row['captures']={}
    menu=ui('add-menu')
    home=page.locator('.decor-grid.home > button')
    picker=ui('decor-category')
    items=page.locator('.decor-grid .decor-use')
    search=ui('decor-search')
    report=row['layout']={}
    page.set_default_timeout(25000)
    def capture(name):
        page.mouse.move(5,5)
        page.evaluate(browser['CAMERA']['RAF'])
        shot[name]=sha256(page.screenshot(path=target/(name+'.png'))).hexdigest()

    def layout(name):
        data=report[name]=menu.evaluate(LAYOUT)
        print(name,data,flush=True)
        require(data['left']>=0 and data['right']<=data['width']+1 and data['top']>=0 and
                data['bottom']<=data['height']+1,'Offscreen dialog')
        if not baseline:
            require(data['overflow']<=1 and not data['errors'],'Label clipping in '+name+str(data))

    def library():
        ui('add').click()
        ui('add-decorations').click()
        expect(menu).to_be_visible()

    def ids():
        return items.evaluate_all("nodes=>nodes.map(n=>n.id.slice('nw-decor-'.length))")

    library()
    layout('desktop')
    capture('categories')
    row['home']=home.evaluate_all(TILES)
    if not baseline:
        ui('decor-tab-1').click()
        require(ids()==['apple'],'Lost legacy favorite')
        expect(menu.get_by_role('button',name='Apple tree styles')).to_contain_text('Random')
        ui('star-apple').click()
        ui('decor-tab-2').click()
        require(ids()==['shrub'],'Lost legacy recent item')
        ui('decor-tab-0').click()
        expect(home).to_have_count(12)
        row['legacyPreferences']=True
    home.first.click()
    options=picker.locator('option').evaluate_all('nodes=>nodes.map(o=>[o.value,o.textContent])')
    require(options[0]==['','All categories'],'Missing All categories')
    row['options']=options[1:]
    if baseline:
        require([k for k,label in options[1:]]==['Plants','Fences','Everyday'],'Wrong RW-07 groups')
    else:
        spec=json.loads((HERE/'categories.json').read_bytes())
        require(len(spec)==12 and options[1:]==[[k,label] for k,label,_ in spec],'Wrong dropdown')
        require([tile['name'] for tile in row['home']]==[label for k,label,_ in spec],'Wrong category names')
        require(len(options)==13,'Missing category')
    catalog=row['catalog']={}
    for key,label in options[1:]:
        picker.select_option(key)
        catalog[key]=items.evaluate_all(TILES)
        require(catalog[key],'Empty '+label)
    flat=[tile for group in catalog.values() for tile in group]
    require(len(flat)==len({x['kind'] for x in flat})==168,'Missing or duplicate item')
    require(all(x['width']==248 and x['height']==144 for x in flat),'Changed thumbnail size')
    print('Catalog',[(k,len(v)) for k,v in catalog.items()],flush=True)
    if baseline:
        return
    expected={k:members for k,label,members in spec}
    sections=report['sections']={}
    for key,group in catalog.items():
        require([x['kind'] for x in group]==expected[key],'Incorrect catalog order in '+key)
        require(all(x['name'] for x in group),'Blank item label')
    require(len(set(h['rgba'] for h in row['home']))==len(expected),'Duplicate category icon')
    desktop=report['desktop']
    require(desktop['contentHeight']<=desktop['bodyHeight']+1,'Clipped desktop category cards')
    picker.select_option('')
    back=menu.locator('h2 button').first
    close=menu.locator('h2 button').last
    row['counts']={}
    for i,(k,label,members) in enumerate(spec):
        btn=home.nth(i)
        hint=btn.get_attribute('aria-description')
        require(hint and str(len(members)) in hint,'Missing accessible category count for '+k)
        count=btn.get_attribute('data-count')
        require(count==str(len(members)),'Wrong category count for '+k)
        row['counts'][k]=int(count)
        btn.click()
        expect(picker).to_have_value(k)
        require(ids()==members,'Wrong home tile destination '+k)
        data=sections[k]=menu.evaluate(LAYOUT)
        require(data['overflow']<=1 and not data['errors'],'Clipped item in '+k+' '+str(data))
        if 'bench' in members:
            capture('furniture')
        back.click()
        expect(home).to_have_count(len(spec))
    print('All category tiles and picker entries agree',flush=True)

    def check_search(query,kind):
        search.fill(query)
        require(kind in ids(),'Missing '+kind+' for '+query)
        return ids()

    row['search']={}
    home.first.click()
    for query,kind in [('lamppost','lantern'),('cherry blossom','cherry'),('split rail','rail'),
                       ('barrels','cask'),('bench','bench')]:
        row['search'][query]=check_search(query,kind)
    search.press('Escape')
    expect(picker).to_have_value(spec[0][0])
    back.click()
    expect(home).to_have_count(len(spec))
    check_search('bench','bench')
    ui('star-bench').click()
    expect(ui('star-bench')).to_have_attribute('aria-pressed','true')
    ui('decor-tab-1').click()
    require(ids()==['bench'],'Favorites list')
    menu.get_by_role('button',name='Bench styles',exact=True).click()
    ui('decor-grid').get_by_role('button',name='Wood',exact=True).click()
    back.click()
    require(ids()==['bench'],'Lost Favorites after viewing styles')
    back.click()
    expect(home).to_have_count(len(spec))
    back.click()
    expect(ui('add-decorations')).to_be_visible()
    ui('add-decorations').click()
    close.click()
    expect(menu).to_be_hidden()
    print('Search, style navigation, favorites and Back passed',flush=True)

    def load_map(data):
        ui('open').set_input_files(dict(name='Clear.mappo.json',mimeType='application/json',buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        page.evaluate(browser['CAMERA']['RAF'])
        expect(ui('map-name')).to_have_text(json.loads(data)['project']['world']['name'])

    def save():
        with page.expect_download() as event:
            ui('save').evaluate('b=>b.click()')
        return event.value.path().read_bytes()

    initial=decor['clearing']()
    base=json.loads(initial)
    load_map(initial)
    library()
    ui('decor-tab-1').click()
    require(ids()==['bench'],'Favorite did not survive file change')
    menu.get_by_role('button',name='Bench styles',exact=True).click()
    require(ui('decor-grid').locator('button').all_text_contents()==['Wood','Stone'],'Bench style list')
    wood=ui('decor-grid').get_by_role('button',name='Wood',exact=True)
    wood.click()
    expect(wood).to_have_attribute('aria-pressed','true')
    menu.get_by_role('button',name='Place bench',exact=True).click()
    area=ui('map').bounding_box()
    page.mouse.click(round(area['x']+area['width']/2-140),round(area['y']+area['height']/2-40))
    card=ui('yard-card')
    expect(card).to_be_visible()
    turn=card.locator('[aria-label=Rotation]')
    turn.fill('61')
    expect(turn).to_have_value('61')
    card.locator('[data-action=close]').click()
    expect(card).to_be_hidden()
    page.mouse.move(5,5)
    data=save()
    saved=json.loads(data)
    item,=saved['canvas']['decorations']
    require(item['kind']=='bench' and item['variant']==0 and item['turn']==61,'Placed bench changed')
    require(saved['project']==base['project'],'Decoration mutated the physical world')
    row['placed']=item
    load_map(initial)
    load_map(data)
    reopened=json.loads(save())
    require(all(saved.get(k)==reopened.get(k) for k in ('project','canvas','palette','scatter','workspace')),
            'Reopened placement changed')
    row['saved']=True
    library()
    ui('decor-tab-2').click()
    require(ids()==['bench','shrub'],'Recent items did not survive reopening')
    expect(ui('star-bench')).to_have_attribute('aria-pressed','true')
    expect(menu.get_by_role('button',name='Bench styles')).to_contain_text('Wood')
    ui('star-bench').click()
    ui('decor-tab-1').click()
    require(not ids(),'Favorite removal failed')
    ui('decor-tab-0').click()
    expect(home).to_have_count(len(spec))
    print('Placed wood bench, rotated to 61°, saved and reopened',flush=True)

    page.set_viewport_size(dict(width=390,height=670))
    page.evaluate(browser['CAMERA']['RAF'])
    layout('narrow')
    home.last.scroll_into_view_if_needed()
    capture('narrow')
    home.last.click()
    require(ids()==spec[-1][2],'Last category unreachable on narrow viewport')
    layout('narrowList')
    items.last.scroll_into_view_if_needed()
    expect(items.last).to_be_in_viewport()
    back.click()
    expect(home.first).to_be_in_viewport()
    close.click()
    row['navigationPassed']=True



if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine',choices=['firefox','chromium'])
    parser.add_argument('html',type=Path)
    parser.add_argument('output',type=Path)
    archived=parser.add_mutually_exclusive_group()
    archived.add_argument('--rw07',action='store_true')
    archived.add_argument('--rw08',action='store_true')
    args=parser.parse_args()
    checkpoint=HERE.parent/('rw07' if args.rw07 else 'rw08' if args.rw08 else 'rdg06b')
    pin=json.loads((checkpoint/'reference.json').read_bytes())['sha256']
    args.output.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw:
        app=browser['launch'](pw,args.engine)
        try:
            result=browser['visit'](app,args.engine,args.html,pin,
                lambda page,row:inspect(page,row,args.output,args.rw07),'' if args.rw07 else LEGACY)
        finally:
            app.close()
    (args.output/'browser.json').write_text(json.dumps(result,indent=2)+'\n')
    print('PASS decoration library',args.engine)
