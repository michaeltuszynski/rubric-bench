import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diffRuns, evaluateCase, summarizeRun } from '../src/scoring.js';
import type { CaseResult, GoldenCase } from '../src/types.js';

const goldenCase: GoldenCase = {
  id: 'c1',
  question: {
    id: 'q1',
    prompt: 'Why median?',
    modelAnswer: 'Resistant to outliers.',
    rubric: [{ id: 'r1', description: 'mentions outliers', weight: 1 }],
  },
  studentAnswer: 'Because outliers.',
  expected: { verdict: 'partial', feedbackMustMention: ['outlier'] },
  tags: ['stats'],
};

test('evaluateCase passes when verdict and required feedback both match', () => {
  const result = evaluateCase(goldenCase, {
    verdict: 'partial',
    score: 0.5,
    feedback: 'Right idea, but say more about Outliers pulling the mean.',
  });
  assert.equal(result.pass, true);
  assert.deepEqual(result.missingFeedback, []);
  assert.equal(result.expected, 'partial');
  assert.equal(result.actual, 'partial');
});

test('evaluateCase fails when a forbidden tone term appears in feedback', () => {
  const toneCase = {
    ...goldenCase,
    expected: { verdict: 'partial' as const, feedbackForbidden: ['unfortunately', 'you failed'] },
  };
  const result = evaluateCase(toneCase, {
    verdict: 'partial',
    score: 0.5,
    feedback: 'Unfortunately this misses the point of outliers.',
  });
  assert.equal(result.pass, false);
  assert.deepEqual(result.forbiddenFeedback, ['unfortunately']);
  assert.equal(result.feedback, 'Unfortunately this misses the point of outliers.');
});

test('evaluateCase fails when required feedback term is missing', () => {
  const result = evaluateCase(goldenCase, {
    verdict: 'partial',
    score: 0.5,
    feedback: 'Right idea, but incomplete.',
  });
  assert.equal(result.pass, false);
  assert.deepEqual(result.missingFeedback, ['outlier']);
});

test('summarizeRun computes accuracy and per-tag breakdown', () => {
  const results: CaseResult[] = [
    {
      caseId: 'a',
      expected: 'correct',
      actual: 'correct',
      pass: true,
      missingFeedback: [],
      forbiddenFeedback: [],
      feedback: '',
      tags: ['stats'],
    },
    {
      caseId: 'b',
      expected: 'incorrect',
      actual: 'correct',
      pass: false,
      missingFeedback: [],
      forbiddenFeedback: [],
      feedback: '',
      tags: ['stats', 'adversarial'],
    },
  ];
  const summary = summarizeRun('grader-1', 'set', '1.0', results);
  assert.equal(summary.total, 2);
  assert.equal(summary.passed, 1);
  assert.equal(summary.accuracy, 0.5);
  assert.deepEqual(summary.byTag.stats, { total: 2, passed: 1 });
  assert.deepEqual(summary.byTag.adversarial, { total: 1, passed: 0 });
});

test('diffRuns reports regressions and improvements by case id', () => {
  const mk = (caseId: string, pass: boolean): CaseResult => ({
    caseId,
    expected: 'correct',
    actual: pass ? 'correct' : 'incorrect',
    pass,
    missingFeedback: [],
    forbiddenFeedback: [],
    feedback: '',
    tags: [],
  });
  const before = summarizeRun('g', 'set', '1.0', [mk('a', true), mk('b', false), mk('c', true)]);
  const after = summarizeRun('g', 'set', '1.0', [mk('a', false), mk('b', true), mk('c', true)]);
  const diff = diffRuns(before, after);
  assert.deepEqual(
    diff.regressions.map((r) => r.caseId),
    ['a'],
  );
  assert.deepEqual(
    diff.improvements.map((r) => r.caseId),
    ['b'],
  );
  assert.equal(diff.unchanged, 1);
});

test('diffRuns refuses to compare different golden set versions', () => {
  const before = summarizeRun('g', 'set', '1.0', []);
  const after = summarizeRun('g', 'set', '2.0', []);
  assert.throws(() => diffRuns(before, after), /different golden sets/);
});
