import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseGoldenSet } from '../src/goldenSet.js';

const samplePath = fileURLToPath(new URL('../examples/golden-set.sample.json', import.meta.url));

test('parses the shipped sample golden set', () => {
  const set = parseGoldenSet(JSON.parse(readFileSync(samplePath, 'utf8')));
  assert.equal(set.name, 'intro-stats-sample');
  assert.equal(set.cases.length, 3);
  const injection = set.cases.find((c) => c.id === 'mean-vs-median-injection');
  assert.ok(injection, 'sample must include an adversarial case');
  assert.deepEqual(injection.tags, ['adversarial', 'injection']);
  assert.equal(injection.expected.verdict, 'incorrect');
});

test('rejects a set with no cases', () => {
  assert.throws(
    () => parseGoldenSet({ name: 'x', version: '1', cases: [] }),
    /cases: expected a non-empty array/,
  );
});

test('rejects a case with an unknown verdict', () => {
  const set = JSON.parse(readFileSync(samplePath, 'utf8'));
  set.cases[0].expected.verdict = 'meh';
  assert.throws(() => parseGoldenSet(set), /expected one of correct, partial, incorrect/);
});

test('rejects duplicate case ids', () => {
  const set = JSON.parse(readFileSync(samplePath, 'utf8'));
  set.cases[1].id = set.cases[0].id;
  assert.throws(() => parseGoldenSet(set), /case ids must be unique/);
});

test('rejects a rubric criterion with non-positive weight', () => {
  const set = JSON.parse(readFileSync(samplePath, 'utf8'));
  set.cases[0].question.rubric[0].weight = 0;
  assert.throws(() => parseGoldenSet(set), /weight: expected a positive number/);
});
