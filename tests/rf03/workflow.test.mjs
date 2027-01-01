import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflowFindings} from '../../scripts/development/native-security-sentinel.mjs';
const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');
const workflow=read('.github/workflows/royal-restoration.yml');
const [pack,smoke]=workflow.split('\n  windows-package:\n')[1].split('\n  windows-smoke:\n');

test('full draft coverage uses the existing sealed editor with read-only pinned actions',()=>{
  assert.deepEqual(workflowFindings(workflow),[]);
  assert.equal(workflow.match(/^    runs-on: windows-2025$/gm).length,1);
  for(const job of [pack,smoke]){
    assert(job.includes("if: needs.route.outputs.tier == 'full'"));
    assert(job.includes('needs.preview.outputs.digest'));
    assert(job.includes('desktop/ci/fetch-runtime.cjs win32'));
    assert.doesNotMatch(job,/build:preview|--no-sandbox|continue-on-error|secrets\.|overwrite: true/);
  }
  assert(pack.includes('preview-evidence.mjs restore preview artifacts/preview'));
  assert(pack.includes('desktop/packaging/distribution.py'));
  assert(smoke.includes('desktop/packaging/windows.py'));
  assert(smoke.includes('needs.desktop-linux.outputs.asar'));
  for(const output of ['digest','attempt'])assert(smoke.includes('needs.windows-package.outputs.'+output));
  assert(smoke.includes('windows-input-${{ github.run_id }}-${{ needs.windows-package.outputs.attempt }}'));
  assert(smoke.includes('/check/windows.json'));
});

test('both desktop hosts require the older save, restart, and native file cases',()=>{
  const script=read('desktop/tests/smoke.sh');
  const windows=read('desktop/packaging/windows.py');
  for(const mode of ['native','compat','reopen','first','restore','labelGuard','cleanRestart']){
    assert(script.includes('runElectronCase '+mode+' '));
    assert(windows.includes("'"+mode+"':"));
    assert(read('desktop/ci/evidence.cjs').includes("'"+mode+"'"));
  }
  // A fresh profile for the second launch could hide a stale recovery reminder.
  assert.match(script,/^runElectronCase labelGuard (\S+)\s+runElectronCase cleanRestart \1$/m);
  assert.match(windows,/'labelGuard':'([^']+)',\s*'cleanRestart':'\1'/);
  assert.match(read('desktop/tests/qualification/windows.py'),
    /test\('labelGuard','labelGuard',profile='([^']+)'\)\s+test\('cleanRestart','cleanRestart',profile='\1'\)/);
  assert(!read('desktop/main.cjs').includes('tests/'));
  assert(!read('desktop/forge.config.cjs').includes('runtime.cjs'));
});
