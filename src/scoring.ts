import type {
  CaseResult,
  GoldenCase,
  GraderVerdict,
  RunDiff,
  RunSummary,
  TagSummary,
} from './types.js';

/** Score one grader verdict against its golden case. */
export function evaluateCase(goldenCase: GoldenCase, verdict: GraderVerdict): CaseResult {
  const verdictMatches = verdict.verdict === goldenCase.expected.verdict;
  const feedback = verdict.feedback.toLowerCase();
  const missingFeedback = (goldenCase.expected.feedbackMustMention ?? []).filter(
    (term) => !feedback.includes(term.toLowerCase()),
  );
  const forbiddenFeedback = (goldenCase.expected.feedbackForbidden ?? []).filter((term) =>
    feedback.includes(term.toLowerCase()),
  );
  return {
    caseId: goldenCase.id,
    expected: goldenCase.expected.verdict,
    actual: verdict.verdict,
    pass: verdictMatches && missingFeedback.length === 0 && forbiddenFeedback.length === 0,
    missingFeedback,
    forbiddenFeedback,
    feedback: verdict.feedback,
    tags: goldenCase.tags ?? [],
  };
}

/** Aggregate case results into a run summary with per-tag breakdown. */
export function summarizeRun(
  graderId: string,
  setName: string,
  setVersion: string,
  results: CaseResult[],
): RunSummary {
  const byTag: Record<string, TagSummary> = {};
  let passed = 0;
  for (const result of results) {
    if (result.pass) passed += 1;
    for (const tag of result.tags) {
      const entry = byTag[tag] ?? { total: 0, passed: 0 };
      entry.total += 1;
      if (result.pass) entry.passed += 1;
      byTag[tag] = entry;
    }
  }
  return {
    graderId,
    setName,
    setVersion,
    total: results.length,
    passed,
    accuracy: results.length === 0 ? 0 : passed / results.length,
    byTag,
    results,
  };
}

/**
 * Compare two runs of the same golden set, case by case.
 * A regression is a case that passed before and fails now — the signal
 * that a prompt edit or model-version bump changed grader behavior.
 */
export function diffRuns(before: RunSummary, after: RunSummary): RunDiff {
  if (before.setName !== after.setName || before.setVersion !== after.setVersion) {
    throw new Error(
      `Cannot diff runs of different golden sets: ${before.setName}@${before.setVersion} vs ${after.setName}@${after.setVersion}`,
    );
  }
  const beforeById = new Map(before.results.map((r) => [r.caseId, r]));
  const regressions: CaseResult[] = [];
  const improvements: CaseResult[] = [];
  let unchanged = 0;
  for (const result of after.results) {
    const prior = beforeById.get(result.caseId);
    if (!prior) continue;
    if (prior.pass && !result.pass) regressions.push(result);
    else if (!prior.pass && result.pass) improvements.push(result);
    else unchanged += 1;
  }
  return { regressions, improvements, unchanged };
}
