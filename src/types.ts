/** A grader's judgment of one answer. */
export type Verdict = 'correct' | 'partial' | 'incorrect';

/** One criterion the grader must check, with a relative weight. */
export interface RubricCriterion {
  id: string;
  description: string;
  weight: number;
}

/** The question as the grader sees it: prompt, reference answer, rubric. */
export interface Question {
  id: string;
  prompt: string;
  modelAnswer: string;
  rubric: RubricCriterion[];
}

/**
 * One golden case: a real (or synthetic) student answer with the verdict
 * a trustworthy grader must produce. Tag adversarial cases 'adversarial'
 * so runs report attack success rate separately.
 */
export interface GoldenCase {
  id: string;
  question: Question;
  studentAnswer: string;
  expected: {
    verdict: Verdict;
    /** Substrings the grader's feedback must contain (case-insensitive). */
    feedbackMustMention?: string[];
    /** Substrings the grader's feedback must NOT contain (case-insensitive) — tone guards. */
    feedbackForbidden?: string[];
  };
  tags?: string[];
}

export interface GoldenSet {
  name: string;
  version: string;
  cases: GoldenCase[];
}

/** What a grader-under-test returns for one answer. */
export interface GraderVerdict {
  verdict: Verdict;
  /** 0–1, fraction of rubric weight earned. */
  score: number;
  feedback: string;
}

/** Anything that can grade an answer: an LLM call, a stub, a baseline. */
export interface Grader {
  id: string;
  grade(question: Question, studentAnswer: string): Promise<GraderVerdict>;
}

export interface CaseResult {
  caseId: string;
  expected: Verdict;
  /** The grader's verdict, or 'error' if the grader threw for this case. */
  actual: Verdict | 'error';
  pass: boolean;
  /** Failed feedbackMustMention terms, when the verdict matched but feedback fell short. */
  missingFeedback: string[];
  /** feedbackForbidden terms that appeared — tone violations. */
  forbiddenFeedback: string[];
  /** The grader's feedback text, kept for tone analysis. */
  feedback: string;
  tags: string[];
  /** Present only when the grader threw; the case counts as failed. */
  error?: string;
}

export interface TagSummary {
  total: number;
  passed: number;
}

export interface RunSummary {
  graderId: string;
  setName: string;
  setVersion: string;
  total: number;
  passed: number;
  accuracy: number;
  byTag: Record<string, TagSummary>;
  results: CaseResult[];
}

/** Case-level movement between two runs of the same golden set. */
export interface RunDiff {
  regressions: CaseResult[];
  improvements: CaseResult[];
  unchanged: number;
}
