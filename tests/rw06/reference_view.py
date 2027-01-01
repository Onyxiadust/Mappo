"""Use pre-RW-06 display settings for exact comparisons against historical terrain pixels."""
import json
from pathlib import Path
import runpy


def reference_view(page, digest):
    tests = Path(__file__).resolve().parents[1]
    pins = {json.loads((tests / version / 'reference.json').read_bytes())['sha256']
            for version in ('rw06', 'rw07', 'rw08', 'rw09', 'rw10', 'rw11', 'rw12', 'rw13', 'rw14', 'rw15', 'rdg06', 'rdg06b', 'rdg07', 'rdg08', 'rdg10')}
    if digest not in pins and digest != runpy.run_path(str(tests/'current_preview.py'))['preview_pin']():
        return
    # Only these generated fixtures lacked annotations in the old reference.
    # High Pass and authored terrain must retain their original display state.
    generated = page.evaluate("""() => {
        const bands = Mappo.world.getSnapshot().project.world.entities.filter(e => e.kind==='terrainBand');
        return bands.length>0 && bands.every(e => e.origin==='generated' &&
            !e.id.startsWith('e:f6b0abcd7d2d323c3ab79bdba9dda909:'));
    }""")
    if not generated:
        raise AssertionError('Expected generated terrain for the historical pixel comparison')
    # Display preferences can persist across consecutive file loads.
    bands = page.locator('#nw-display-elevation-bands')
    if bands.is_checked():
        bands.evaluate('box => box.click()')
        page.evaluate('async () => {for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)}')
    if bands.is_checked() or not page.locator('#nw-layer-terrainBand').is_checked():
        raise AssertionError('Historical comparison requires visible terrain without contours')
