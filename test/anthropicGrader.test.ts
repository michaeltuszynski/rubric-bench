import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judgeToVerdict, parseJudgment } from '../src/graders/anthropic.js';
import type { Question } from '../src/types.js';

const question: Question = {
  id: 'q1',
  prompt: 'Why median?',
  modelAnswer: 'It resists outliers.',
  rubric: [
    { id: 'c1', description: 'chooses median', weight: 1 },
    { id: 'c2', description: 'explains outliers', weight: 3 },
  ],
};

test('judgeToVerdict applies the all/none/partial policy with weights', () => {
  assert.deepEqual(
    judgeToVerdict(question, [
      { id: 'c1', met: true },
      { id: 'c2', met: true },
    ]),
    { verdict: 'correct', score: 1 },
  );
  assert.equal(
    judgeToVerdict(question, [
      { id: 'c1', met: true },
      { id: 'c2', met: false },
    ]).score,
    0.25,
  );
  assert.deepEqual(
    judgeToVerdict(question, [
      { id: 'c1', met: false },
      { id: 'c2', met: false },
    ]),
    { verdict: 'incorrect', score: 0 },
  );
});

test('parseJudgment reads noisy model output and rejects bad shapes', () => {
  const parsed = parseJudgment('noise {"criteria":[{"id":"c1","met":false}],"feedback":"f"} trail');
  assert.equal(parsed.criteria[0]?.met, false);
  assert.throws(() => parseJudgment('[]'), /No JSON object/);
  assert.throws(() => parseJudgment('{"criteria":"x","feedback":"f"}'), /missing criteria/);
});
