// Read the complete, unfiltered job history before considering any worker artifacts.
import assert from 'node:assert/strict';

const planName = 'Plan exact native qualification';
const positive = value => Number.isSafeInteger(value) && value > 0;

export function selectRetryJobs({pages, runId, source, planAttempt, executionAttempt, names}) {
  assert(typeof runId === 'string' && positive(Number(runId)) && String(Number(runId)) === runId, 'Invalid run ID');
  assert(typeof source === 'string' && /^[0-9a-f]{40}$/.test(source), 'Invalid source SHA');
  assert(positive(planAttempt) && positive(executionAttempt) && planAttempt <= executionAttempt, 'Invalid attempt range');
  assert(Array.isArray(names) && names.length, 'Missing worker names');
  for (const name of names) {
    assert(typeof name === 'string' && name.trim() && name !== planName, 'Invalid worker name');
  }
  assert.equal(new Set(names).size, names.length, 'Duplicate worker name');

  assert(Array.isArray(pages) && pages.length && positive(pages[0]?.total_count), 'Missing jobs page or count');
  const total = pages[0].total_count;
  const ids = new Set();
  const byName = new Map([planName, ...names].map(name => [name, new Map()]));
  for (const page of pages) {
    assert.equal(page?.total_count, total, 'Job count changed during pagination');
    assert(Array.isArray(page.jobs) && page.jobs.length && page.jobs.length <= 100, 'Invalid jobs page');
    for (const job of page.jobs) {
      assert(positive(job?.id) && !ids.has(job.id), 'Invalid or duplicate job ID');
      ids.add(job.id);
      assert.equal(job.run_id, Number(runId), 'Wrong job run');
      assert.equal(job.head_sha, source, 'Wrong job source');
      assert(positive(job.run_attempt) && job.run_attempt <= executionAttempt, 'Invalid job attempt');
      assert(typeof job.name === 'string' && job.name.trim(), 'Missing job name');
      const attempts = byName.get(job.name);
      // A new plan invalidates every result from the previous qualification.
      if (job.run_attempt < planAttempt) continue;
      if (!attempts) {
        assert(!/^Successor (?:scout|grand) offline browser witnesses \([^)]+\)$/.test(job.name),
          'Unexpected browser worker '+job.name);
        continue;
      }
      assert(!attempts.has(job.run_attempt), `Duplicate ${job.name} on attempt ${job.run_attempt}`);
      attempts.set(job.run_attempt, job);
    }
  }
  assert.equal(ids.size, total, 'Incomplete job history');

  const selected = new Map();
  for (const [name, attempts] of byName) {
    let latest;
    for (const job of attempts.values()) {
      if (!latest || job.run_attempt > latest.run_attempt) latest = job;
    }
    assert(latest, `Missing job ${name} for this plan`);
    if (name === planName) assert.equal(latest.run_attempt, planAttempt, 'Qualification plan was superseded');
    // A newer failure must block reuse even when an older green artifact still exists.
    assert.equal(latest.status, 'completed', `Unfinished job ${name}`);
    assert.equal(latest.conclusion, 'success', `Unsuccessful job ${name}`);
    if (name !== planName) selected.set(name, {attempt: latest.run_attempt, id: String(latest.id)});
  }
  return selected;
}
