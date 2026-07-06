import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderDiffText, renderHtmlReport } from '../src/report.js';
import { diffRuns, summarizeRun } from '../src/scoring.js';
import type { CaseResult } from '../src/types.js';

const mk = (caseId: string, pass: boolean, tags: string[] = []): CaseResult => ({
  caseId,
  expected: 'correct',
  actual: pass ? 'correct' : 'incorrect',
  pass,
  missingFeedback: [],
  forbiddenFeedback: [],
  feedback: '',
  tags,
});

test('HTML report contains accuracy, tag rows, failures, and escapes markup', () => {
  const summary = summarizeRun('g<script>', 'set', '1.0', [
    mk('ok-1', true, ['stats']),
    mk('bad-1', false, ['adversarial']),
  ]);
  const html = renderHtmlReport(summary);
  assert.match(html, /1\/2 \(50\.0%\)/);
  assert.match(html, /adversarial/);
  assert.match(html, /bad-1/);
  assert.ok(!html.includes('g<script>'), 'grader id must be escaped');
  assert.ok(html.includes('g&lt;script&gt;'));
});

test('diff text lists regressions first and reports counts', () => {
  const before = summarizeRun('g', 'set', '1.0', [mk('a', true), mk('b', false)]);
  const after = summarizeRun('g', 'set', '1.0', [mk('a', false), mk('b', true)]);
  const text = renderDiffText(diffRuns(before, after));
  assert.match(text, /regressions: 1/);
  assert.match(text, /✗ a: expected correct, got incorrect/);
  assert.match(text, /improvements: 1/);
  assert.match(text, /unchanged: 0/);
});
