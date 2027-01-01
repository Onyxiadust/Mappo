import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {workers} from '../../scripts/development/native-retry.mjs';
import {currentBrowserLanes} from '../../scripts/development/native-current-evidence.mjs';

const adapter = fileURLToPath(new URL('../../scripts/development/native-proof.sh',import.meta.url));
const workflow = readFileSync(new URL('../../.github/workflows/native-successor.yml',import.meta.url),'utf8');

test('plan compatibility is confined to evidence producers and preserves the actual execution', () => {
  const invoke = (plan,actual) => execFileSync('bash',['-ec',`
    source "$1"
    export MAPPO_PLAN_ATTEMPT="$2" GITHUB_RUN_ATTEMPT="$3"
    unset MAPPO_EXECUTION_ATTEMPT
    proof_node -p 'process.env.GITHUB_RUN_ATTEMPT + "/" + process.env.MAPPO_EXECUTION_ATTEMPT'
    test -z "$MAPPO_EXECUTION_ATTEMPT"
    echo "$GITHUB_RUN_ATTEMPT"
  `,'proof-test',adapter,plan,actual],{encoding:'utf8'});
  assert.equal(invoke('1','4'),'1/4\n4\n');
  assert.equal(invoke('2','2'),'2/2\n2\n');
  for (const plan of ['','0','3','01','1 + 1']) assert.throws(() => invoke(plan,'2'));
});

test('the workflow preserves worker names, verifies original inputs and seals outside the proof adapter', () => {
  const actual = [...workflow.matchAll(/^    name: (.*)$/gm)].map(match => match[1]
    .replace('${{ needs.plan.outputs.tier }}','scout')
    .replace('${{ matrix.shard }}','1').replace('${{ matrix.lane }}','scout'));
  assert(actual.includes('Plan exact native qualification'));
  for (const {name} of [...workers({mode:'fast',browser:true}),
    ...workers({tier:'scout',execution:{groups:[{shard:1}]}},currentBrowserLanes('scout'))
      .filter(({slot})=>!slot.startsWith('browser:')||slot==='browser:scout')]) assert(actual.includes(name),name);
  const count = (text,n) => assert.equal(workflow.split(text).length-1,n,text);
  count('name: candidate-history-${{ github.run_id }}-${{ needs.plan.outputs.plan_attempt }}',4);
  count('name: successor-plan-${{ github.run_id }}-${{ needs.plan.outputs.plan_attempt }}',2);
  count('name: fast-route-${{ github.run_id }}-${{ needs.plan.outputs.plan_attempt }}',3);
  count('sha256sum --check -',4);
  count('node scripts/development/native-retry.mjs seal ',4);
  count('native-retry.mjs references',1);
  count('native-retry.mjs stage ',2);
  count('retry-evidence.json',2);
  count('if: github.run_attempt != needs.plan.outputs.plan_attempt',2);
  count('gh api --paginate --slurp',2);
  count('jobs?filter=all&per_page=100',2);
  count('actions: read',2);
  count('merge-multiple: false',4);
  assert.doesNotMatch(workflow,/proof_node scripts\/development\/native-retry|merge-multiple: true|overwrite: true/);
});
