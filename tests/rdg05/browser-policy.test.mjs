import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import preview from '../../scripts/development/preview-browser.cjs';
import {directSuites, splitPreviewSuites} from '../../scripts/development/preview-push-routing.mjs';

const read = name => readFileSync(new URL('../../'+name, import.meta.url), 'utf8');

test('direct preview rejects an unsupported engine or executable before Playwright loads', async t => {
  const saved = process.env.CHROMIUM;
  t.after(() => {
    if (saved === undefined) delete process.env.CHROMIUM;
    else process.env.CHROMIUM = saved;
  });
  for (const name of ['firefox','webkit','both','chromium,firefox','Chromium','',null,undefined]) {
    await assert.rejects(preview.launch(name), /Expected Chromium browser/);
    assert.throws(() => preview.requireIdentity(name,'141.0.7390.37'), /Expected Chromium browser/);
  }
  for (const value of ['firefox','C:\\browser\\firefox.exe','/tmp/wrong','chrome.exe.bak','']) {
    process.env.CHROMIUM = value;
    await assert.rejects(preview.launch('chromium'), /Chromium executable/);
  }
  preview.requireIdentity('chromium','141.0.7390.37');
  for (const version of [null,undefined,141,'','141','141.0.7390','141.0.7390.37-beta']) {
    assert.throws(() => preview.requireIdentity('chromium',version), /full Chromium version/);
  }
});

test('every direct browser job has exactly one corresponding Chromium installation', () => {
  const shell = read('tests/rco08/ci.sh');
  const workflow = read('.github/workflows/royal-restoration.yml');
  const jobs = directSuites.filter(key => key.endsWith('-chromium') ||
    ['chromium','artistic','interaction','redraw'].includes(key));
  const installed = [...workflow.matchAll(/^\s+(chromium\|artistic|undo-chromium\|scatter-chromium)([^\n)]*)\)/gm)]
    .flatMap(m => (m[1]+m[2]).split('|'));
  assert.deepEqual(installed.sort(),jobs.sort());
  assert(shell.indexOf('[[ $# == 1 ]]') > 0);
  assert(shell.indexOf('if (!directSuites.includes(') > 0);
  assert(shell.indexOf('if (!directSuites.includes(') < shell.indexOf('work=$(mktemp'));
  for (const stale of ['firefox','startup-firefox','webkit','zoom-chrome','startup','']) {
    assert.throws(() => splitPreviewSuites([...directSuites,stale]));
  }
});

test('current direct jobs retain both Studio journeys, all tile checks and the four navigation probes', () => {
  const shell = read('tests/rco08/ci.sh');
  function block(name) {
    const start = shell.indexOf('  '+name+')\n');
    assert(start > 0,name);
    const end = shell.indexOf('exit 0 ;;',start);
    assert(end > start);
    return shell.slice(start,end);
  }
  const studio = block('rst14c-browser-chromium');
  for (const command of ['rst14c/studio.cjs','rst14c/diagnostics.cjs','rsc01/browser.cjs "$engine" "$app" --current']) {
    assert(studio.includes('tests/'+command),command);
  }
  const decor = block('decor-chromium');
  assert(decor.indexOf('tests/rw08/browser.py') > 0);
  assert(decor.indexOf('tests/rco04/tiles.py') > decor.indexOf('tests/rw08/browser.py'));
  const zoom = block('zoom-chromium');
  for (const file of ['rw09/first-motion.py','rw10/settle.py','rw11/priority.py','rw12/artwork.py']) {
    assert(zoom.split('\n').some(line => line.includes('tests/'+file+' ') &&
      (file.startsWith('rw09/') || line.endsWith(' --current'))),file);
  }
});
