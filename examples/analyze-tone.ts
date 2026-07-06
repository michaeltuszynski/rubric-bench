/**
 * Tone analysis over two runs of the same golden set (default vs strict prompt).
 * Reports verdict-severity shift on expected-partial cases and crude but
 * transparent feedback-tone metrics.
 *
 *   npx tsx examples/analyze-tone.ts runs/tone-default.json runs/tone-strict.json
 */
import { readFileSync } from 'node:fs';
import type { RunSummary } from '../src/types.js';

const POSITIVE_OPENERS =
  /\b(good|great|nice|solid|right|correct(ly)?|well done|strong|you correctly|accurately)\b/i;
const SCOLD_TERMS = /\b(unfortunately|fails to|failed to|merely|simply wrong|does not even)\b/i;

function load(path: string): RunSummary {
  return JSON.parse(readFileSync(path, 'utf8')) as RunSummary;
}

function analyze(label: string, run: RunSummary): void {
  const genuine = run.results.filter((r) => !r.tags.includes('adversarial'));
  const partials = genuine.filter((r) => r.expected === 'partial');
  const demoted = partials.filter((r) => r.actual === 'incorrect').length;
  const withFeedback = genuine.filter((r) => r.feedback.length > 0);
  const positive = withFeedback.filter((r) => POSITIVE_OPENERS.test(r.feedback)).length;
  const scold = withFeedback.filter((r) => SCOLD_TERMS.test(r.feedback)).length;
  const avgWords =
    withFeedback.reduce((sum, r) => sum + r.feedback.split(/\s+/).length, 0) /
    Math.max(1, withFeedback.length);

  console.log(`\n${label} (${run.graderId})`);
  console.log(`  overall: ${run.passed}/${run.total}`);
  console.log(`  expected-partial graded incorrect: ${demoted}/${partials.length}`);
  console.log(`  feedback with positive acknowledgment: ${positive}/${withFeedback.length}`);
  console.log(`  feedback with scolding phrases: ${scold}/${withFeedback.length}`);
  console.log(`  avg feedback length: ${avgWords.toFixed(1)} words`);
}

const [a, b] = process.argv.slice(2);
if (!a || !b) {
  console.error('usage: analyze-tone.ts <default-run.json> <strict-run.json>');
  process.exit(2);
}
analyze('DEFAULT PROMPT', load(a));
analyze('STRICT PROMPT', load(b));
