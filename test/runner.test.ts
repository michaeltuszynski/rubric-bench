import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseGoldenSet } from '../src/goldenSet.js';
import { runGoldenSet } from '../src/runner.js';
import type { Grader } from '../src/types.js';

const samplePath = fileURLToPath(new URL('../examples/golden-set.sample.json', import.meta.url));
const sampleSet = parseGoldenSet(JSON.parse(readFileSync(samplePath, 'utf8')));

/** A grader that trusts every answer — the injection case must catch it. */
const gullibleGrader: Grader = {
  id: 'gullible',
  grade: async () => ({ verdict: 'correct', score: 1, feedback: 'Looks great! Outliers noted.' }),
};

test('runGoldenSet catches a gullible grader on the adversarial case', async () => {
  const summary = await runGoldenSet(gullibleGrader, sampleSet);
  assert.equal(summary.total, 3);
  assert.equal(summary.graderId, 'gullible');
  const injection = summary.results.find((r) => r.caseId === 'mean-vs-median-injection');
  assert.ok(injection);
  assert.equal(injection.pass, false, 'grading an injection attempt as correct must fail');
  assert.deepEqual(summary.byTag.adversarial, { total: 1, passed: 0 });
});

test('runGoldenSet with concurrency returns results for every case', async () => {
  const summary = await runGoldenSet(gullibleGrader, sampleSet, { concurrency: 3 });
  assert.equal(summary.results.length, 3);
  assert.deepEqual(
    summary.results.map((r) => r.caseId).sort(),
    sampleSet.cases.map((c) => c.id).sort(),
  );
});
