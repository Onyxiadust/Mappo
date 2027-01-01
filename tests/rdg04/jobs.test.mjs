import assert from 'node:assert/strict';
import test from 'node:test';
import {selectRetryJobs} from '../../scripts/development/native-retry-jobs.mjs';

const plan = 'Plan exact native qualification';
const node = 'Successor scout Node (shard 3)';
const browser = 'Successor scout offline browser witnesses (scout)';
const source = 'a'.repeat(40);
const runId = '12345678901';
function job(id, name, run_attempt, changes = {}) {
  return {id, name, run_attempt, run_id: Number(runId), head_sha: source,
    status: 'completed', conclusion: 'success', ...changes};
}
function options(jobs, changes = {}) {
  const pages = [];
  for (let i = 0; i < jobs.length; i += 100) {
    pages.push({total_count: jobs.length, jobs: jobs.slice(i, i + 100)});
  }
  return {pages, runId, source, planAttempt: 1, executionAttempt: 3, names: [node, browser], ...changes};
}
const baseline = [job(1, plan, 1), job(2, node, 1), job(3, browser, 1)];

test('RDG-04 selects latest workers across unordered pages and allows a reducer-only retry', () => {
  const unrelated = Array.from({length: 98}, (_, i) => job(i + 10, 'Other job ' + i, 1, {conclusion: 'skipped'}));
  const jobs = [job(40000000001, browser, 2), ...unrelated,
    job(5, 'Reducer', 3, {status: 'in_progress', conclusion: null}),
    job(3, browser, 1, {conclusion: 'failure'}), job(2, node, 1), job(1, plan, 1)];
  assert.deepEqual(selectRetryJobs(options(jobs)), new Map([
    [node, {attempt: 1, id: '2'}], [browser, {attempt: 2, id: '40000000001'}]
  ]));
});

test('RDG-04 honors the latest plan and never reuses work from an earlier plan', () => {
  const old = [job(1, plan, 1, {conclusion: 'failure'}), job(2, node, 1), job(3, browser, 1)];
  const jobs = [...old, job(4, plan, 2), job(5, node, 2)];
  assert.throws(() => selectRetryJobs(options(jobs, {planAttempt: 2})), /Missing job/);
  assert.throws(() => selectRetryJobs(options(jobs)), /superseded/);
  assert.deepEqual(selectRetryJobs(options([...jobs, job(6, browser, 3)], {planAttempt: 2})), new Map([
    [node, {attempt: 2, id: '5'}], [browser, {attempt: 3, id: '6'}]
  ]));
});

test('RDG-04 rejects failed, missing or superseded plans and requires exact worker names', () => {
  assert.throws(() => selectRetryJobs(options(baseline.slice(1))), /Missing job/);
  assert.throws(() => selectRetryJobs(options([job(1, plan, 1, {conclusion: 'failure'}), ...baseline.slice(1)])), /Unsuccessful/);
  assert.throws(() => selectRetryJobs(options([...baseline, job(4, plan, 3, {conclusion: 'failure'})])), /superseded/);
  assert.throws(() => selectRetryJobs(options(baseline, {names: [node.toLowerCase(), browser]})), /Missing job/);
});

test('RDG-04 a later unfinished or unsuccessful worker blocks an earlier success', () => {
  for (const conclusion of ['failure', 'skipped', 'cancelled', 'timed_out', 'neutral', null, undefined]) {
    assert.throws(() => selectRetryJobs(options([...baseline, job(4, node, 2, {conclusion})])), /Unsuccessful/);
  }
  for (const status of ['queued', 'in_progress', undefined]) {
    assert.throws(() => selectRetryJobs(options([job(4, browser, 3, {status}), ...baseline])), /Unfinished/);
  }
});

test('RDG-04 rejects duplicates even when jobs span pages or a later retry succeeded', () => {
  for (const name of [plan, node, browser]) {
    assert.throws(() => selectRetryJobs(options([...baseline, job(4, name, 1), job(5, node, 2)])), /Duplicate/);
  }
  const extra = Array.from({length: 97}, (_, i) => job(i + 10, 'Other job ' + i, 1));
  assert.throws(() => selectRetryJobs(options([...baseline, ...extra, job(3, 'Other job', 2)])), /duplicate job ID/);
  assert.throws(() => selectRetryJobs(options([...baseline, ...extra, job(200, node, 1)])), /Duplicate/);
});

test('RDG-04 rejects incomplete, inconsistent and malformed pagination', () => {
  const first = {jobs: baseline, total_count: 4};
  for (const pages of [null, [], [null], [first], [{...first, total_count: 2}],
    [{...first, total_count: '3'}], [first, {total_count: 5, jobs: [job(4, node, 2)]}],
    [first, {total_count: 4, jobs: null}], [first, {total_count: 4, jobs: []}]]) {
    assert.throws(() => selectRetryJobs(options(baseline, {pages})), /page|count|history/);
  }
});

test('RDG-04 checks the run, source, IDs and attempt bounds of every API row', () => {
  for (const changes of [{run_id: 1}, {run_id: runId}, {head_sha: 'b'.repeat(40)}, {name: ''},
    {id: null}, {id: '4'}, {id: 2 ** 53}, {id: -1}, {run_attempt: 0}, {run_attempt: 4},
    {run_attempt: '2'}, {run_attempt: 1.5}, {run_attempt: undefined}]) {
    assert.throws(() => selectRetryJobs(options([...baseline, job(4, 'Unrelated', 1, changes)])), /job/);
  }
});

test('RDG-04 rejects ambiguous or invalid expectations', () => {
  for (const changes of [{runId: Number(runId)}, {runId: '0' + runId}, {source: 'abc'},
    {planAttempt: 0}, {executionAttempt: 0}, {planAttempt: 4}, {executionAttempt: '3'},
    {names: []}, {names: [node, node]}, {names: [plan]}, {names: ['']}, {names: [null]}]) {
    assert.throws(() => selectRetryJobs(options(baseline, changes)), /run ID|source|attempt|worker/);
  }
});

test('RDG-04 rejects unexpected browser workers for this plan and ignores superseded attempts', () => {
  for (const lane of ['scout-firefox', 'current-api-webkit', 'invented']) {
    const extra = job(4, 'Successor scout offline browser witnesses ('+lane+')', 1);
    assert.throws(() => selectRetryJobs(options([...baseline, extra])), /Unexpected browser worker/);
    const current = baseline.map(row => ({...row, run_attempt:2}));
    assert.equal(selectRetryJobs(options([extra, ...current], {planAttempt:2})).size, 2);
  }
});
