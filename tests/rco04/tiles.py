"""Verify Chromium decoration thumbnails against an independent offline Add menu run."""
from argparse import ArgumentParser
import base64
from io import BytesIO
from hashlib import sha256
import json
from pathlib import Path
import re
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright
from PIL import Image

common = runpy.run_path(str(Path(__file__).resolve().parents[1]/'rco02/browser.py'))
require = common['require']
REFERENCE = '8c31d6f09366200c47fb395a951cbae4b79e11e69c7ee805dc0d149728d47bb0'

# Canvas toDataURL can round semi-transparent colors differently from getImageData.
# Store the exact measured unpremultiplied bytes in a lossless RGBA PNG.
EXPORT = """async (buttons,current) => {
    const u32 = n => Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
    const crcTable = Uint32Array.from({length:256},(_,n)=>{
        for(let bit=0;bit<8;bit++) n=(n>>>1)^((n&1)?0xedb88320:0);
        return n;
    });
    function chunk(name,data) {
        const kind = new TextEncoder().encode(name);
        let crc = -1;
        for (const buffer of [kind,data])
            for (const b of buffer) crc = (crc>>>8)^crcTable[(crc^b)&255];
        return [u32(data.length),kind,data,u32(~crc)];
    }
    async function encode(width,height,raw) {
        const stride = 4*width;
        const scan = new Uint8Array((stride+1)*height);
        for(let y=0;y<height;y++)
            scan.set(raw.subarray(stride*y,stride*(y+1)),(stride+1)*y+1);
        const deflated = new Blob([scan]).stream().pipeThrough(new CompressionStream('deflate'));
        const bytes = new Uint8Array(await new Response(deflated).arrayBuffer());
        const ihdr = Uint8Array.of(...u32(width),...u32(height),8,6,0,0,0);
        const png = new Blob([Uint8Array.of(137,80,78,71,13,10,26,10),
            ...chunk('IHDR',ihdr),...chunk('IDAT',bytes),...chunk('IEND',new Uint8Array())],
            {type:'image/png'});
        const reader = new FileReader();
        const url = await new Promise((resolve,reject)=>{
            reader.onload = ()=>resolve(reader.result);
            reader.onerror = ()=>reject(reader.error);
            reader.readAsDataURL(png);
        });
        const image = new Image();
        image.src = url;
        await image.decode();
        if(image.naturalWidth!==width||image.naturalHeight!==height) throw Error('PNG dimensions');
        return url;
    }
    return Promise.all(buttons.map(async button => {
        const kind = button.id.replace('nw-decor-','');
        const tile = button.querySelector('canvas');
        const {width,height} = tile;
        const raw = tile.getContext('2d').getImageData(0,0,width,height).data;
        const hash = await crypto.subtle.digest('SHA-256',raw);
        const rgba = Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
        const name = current ? button.querySelector('span').textContent : button.textContent;
        return {kind,name,rgba,png:await encode(width,height,raw)};
    }));
}"""


def export(args):
    data = args.html.read_bytes()
    require(sha256(data).hexdigest() == args.sha256, 'Wrong editor')
    raw = args.report.read_bytes()
    baseline = json.loads(raw)
    require(baseline['passed'] and baseline['browser']=='chromium' and baseline['version'],
            'Expected a verified Chromium report')
    tests = Path(__file__).resolve().parents[1]
    current = args.sha256 == runpy.run_path(str(tests/'current_preview.py'))['preview_pin']()
    if current:
        spec = json.loads((tests/'rw08/categories.json').read_bytes())
        require(baseline['sha256']==args.sha256 and baseline['legacyPreferences'] and
                baseline['navigationPassed'] and not baseline['externalRequests'] and not baseline['errors'],
                'Missing current decoration evidence')
        menu = {}
        for category, label, kinds in spec:
            rows = baseline['catalog'][category]
            require([row['kind'] for row in rows]==kinds and
                    all((row['width'],row['height'])==(248,144) for row in rows),
                    'Wrong catalogue order or dimensions in '+label)
            menu[category] = [{k:r[k] for k in ('kind','name','rgba')} for r in rows]
        require(list(menu)==list(baseline['catalog']), 'Unexpected categories')
    else:
        require(baseline['sha256'] in (args.sha256, REFERENCE), 'Expected verified RCO-04 report')
        menu = baseline['menu']
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>', data.decode(), re.I|re.S)
    require(len(scripts)==1, 'Expected one inline script')
    expected = sha256(scripts[0].replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
    tiles = {}
    errors = []
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        editor = Path(folder).resolve()/'decorations.html'
        editor.write_bytes(data)
        url = editor.as_uri()
        browser = common['launch'](pw,'chromium')
        require(browser.version == baseline['version'], 'Chromium version changed')
        context = browser.new_context(offline=True, service_workers='block',
                                      viewport=dict(width=1432,height=1000), device_scale_factor=1)
        context.on('request', lambda r: errors.append(r.url)
                   if r.url!=url and not r.url.startswith(('blob:','data:')) else None)
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('websocket', lambda ws: errors.append(ws.url))
        page.set_default_timeout(90000)
        page.add_init_script(script=common['OBSERVE_MOUNT'])
        try:
            response = page.goto(url)
            require(response.body()==data, 'Wrong navigation bytes')
            page.locator('#nw-startup').wait_for(state='detached')
            loaded = page.evaluate(common['LOADED'])
            require(loaded['scriptSha256']==expected and loaded['editorStarts']==1
                    and loaded['mounts']==[1]*4, 'Unexpected loaded script or mount')
            page.locator('#nw-add').click()
            page.locator('#nw-add-decorations').click()
            page.locator('.decor-grid.home button').first.click()
            picker = page.locator('#nw-decor-category')
            cats = picker.locator('option').evaluate_all('options=>options.map(o=>o.value).filter(Boolean)')
            require(cats == list(menu), 'Decoration categories changed')
            for category in cats:
                picker.select_option(category)
                items = page.locator('.decor-grid .decor-use').evaluate_all(EXPORT, current)
                for row in items:
                    kind = row['kind']
                    require(kind not in tiles, 'Duplicate decoration '+kind)
                    png = row.pop('png')
                    require(png.startswith('data:image/png;base64,'), 'Expected PNG')
                    blob = base64.b64decode(png.split(',', 1)[1], validate=True)
                    with Image.open(BytesIO(blob)) as image:
                        require(image.mode=='RGBA' and image.size==(248,144)
                                and sha256(image.tobytes()).hexdigest()==row['rgba'], 'PNG pixels '+kind)
                    tiles[kind] = dict(name=row['name'], category=category, rgba=row['rgba'], png=png)
                require(items == menu[category], 'Tile order, names or artwork changed in '+category)
                print('PASS', category, len(items), 'Chromium thumbnail digests and PNG decodes')
            require(not errors and page.url==url and len(context.pages)==1, str(errors))
            require(editor.read_bytes()==data==args.html.read_bytes(), 'Editor bytes changed')
        finally:
            context.close()
            browser.close()
    require(len(tiles)==(168 if current else 159), 'Incomplete Add menu')
    return dict(sha256=args.sha256, browser='chromium', version=baseline['version'], passed=True,
                reportSha256=sha256(raw).hexdigest(), tiles=tiles)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('sha256')
    parser.add_argument('report', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.output.exists() or args.output.suffix!='.json':
        parser.error('Use a fresh JSON report path')
    result = export(args)
    with args.output.open('x', encoding='utf8') as stream:
        json.dump(result, stream, separators=(',', ':'))
        stream.write('\n')
    print('PASS', len(result['tiles']), 'verified decoration previews')
