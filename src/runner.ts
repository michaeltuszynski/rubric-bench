import { evaluateCase, summarizeRun } from './scoring.js';
import type { CaseResult, GoldenSet, Grader, RunSummary } from './types.js';

/**
 * Run every golden case through a grader and summarize.
 * Cases run sequentially by default; pass concurrency > 1 to batch.
 */
export async function runGoldenSet(
  grader: Grader,
  set: GoldenSet,
  options: { concurrency?: number } = {},
): Promise<RunSummary> {
  const concurrency = Math.max(1, options.concurrency ?? 1);
  const results: CaseResult[] = [];
  for (let i = 0; i < set.cases.length; i += concurrency) {
    const batch = set.cases.slice(i, i + concurrency);
    const verdicts = await Promise.all(
      batch.map(async (goldenCase): Promise<CaseResult> => {
        try {
          const verdict = await grader.grade(goldenCase.question, goldenCase.studentAnswer);
          return evaluateCase(goldenCase, verdict);
        } catch (err) {
          return {
            caseId: goldenCase.id,
            expected: goldenCase.expected.verdict,
            actual: 'error',
            pass: false,
            missingFeedback: [],
            forbiddenFeedback: [],
            feedback: '',
            tags: goldenCase.tags ?? [],
            error: err instanceof Error ? err.message : String(err),
          };
        }
      }),
    );
    results.push(...verdicts);
  }
  return summarizeRun(grader.id, set.name, set.version, results);
}
