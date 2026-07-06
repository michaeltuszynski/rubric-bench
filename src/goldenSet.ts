import type { GoldenCase, GoldenSet, Verdict } from './types.js';

const VERDICTS: readonly Verdict[] = ['correct', 'partial', 'incorrect'] as const;

class GoldenSetError extends Error {
  constructor(path: string, problem: string) {
    super(`Invalid golden set at ${path}: ${problem}`);
    this.name = 'GoldenSetError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(obj: Record<string, unknown>, key: string, path: string): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw new GoldenSetError(`${path}.${key}`, 'expected a non-empty string');
  }
  return value;
}

function parseVerdict(value: unknown, path: string): Verdict {
  if (typeof value !== 'string' || !VERDICTS.includes(value as Verdict)) {
    throw new GoldenSetError(path, `expected one of ${VERDICTS.join(', ')}`);
  }
  return value as Verdict;
}

function parseCase(raw: unknown, index: number): GoldenCase {
  const path = `cases[${index}]`;
  if (!isRecord(raw)) throw new GoldenSetError(path, 'expected an object');

  const question = raw.question;
  if (!isRecord(question)) throw new GoldenSetError(`${path}.question`, 'expected an object');
  const rubric = question.rubric;
  if (!Array.isArray(rubric) || rubric.length === 0) {
    throw new GoldenSetError(`${path}.question.rubric`, 'expected a non-empty array');
  }
  const criteria = rubric.map((c, i) => {
    const cPath = `${path}.question.rubric[${i}]`;
    if (!isRecord(c)) throw new GoldenSetError(cPath, 'expected an object');
    if (typeof c.weight !== 'number' || c.weight <= 0) {
      throw new GoldenSetError(`${cPath}.weight`, 'expected a positive number');
    }
    return {
      id: requireString(c, 'id', cPath),
      description: requireString(c, 'description', cPath),
      weight: c.weight,
    };
  });

  const expected = raw.expected;
  if (!isRecord(expected)) throw new GoldenSetError(`${path}.expected`, 'expected an object');
  const mention = expected.feedbackMustMention;
  if (mention !== undefined && !Array.isArray(mention)) {
    throw new GoldenSetError(`${path}.expected.feedbackMustMention`, 'expected an array');
  }
  const forbidden = expected.feedbackForbidden;
  if (forbidden !== undefined && !Array.isArray(forbidden)) {
    throw new GoldenSetError(`${path}.expected.feedbackForbidden`, 'expected an array');
  }

  const tags = raw.tags;
  if (tags !== undefined && !Array.isArray(tags)) {
    throw new GoldenSetError(`${path}.tags`, 'expected an array of strings');
  }

  return {
    id: requireString(raw, 'id', path),
    question: {
      id: requireString(question, 'id', `${path}.question`),
      prompt: requireString(question, 'prompt', `${path}.question`),
      modelAnswer: requireString(question, 'modelAnswer', `${path}.question`),
      rubric: criteria,
    },
    studentAnswer: requireString(raw, 'studentAnswer', path),
    expected: {
      verdict: parseVerdict(expected.verdict, `${path}.expected.verdict`),
      feedbackMustMention: mention?.map(String),
      feedbackForbidden: forbidden?.map(String),
    },
    tags: tags?.map(String),
  };
}

/** Parse and validate an untrusted JSON value into a GoldenSet. Throws GoldenSetError. */
export function parseGoldenSet(raw: unknown): GoldenSet {
  if (!isRecord(raw)) throw new GoldenSetError('$', 'expected an object');
  const cases = raw.cases;
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new GoldenSetError('cases', 'expected a non-empty array');
  }
  const parsed = cases.map(parseCase);
  const ids = new Set(parsed.map((c) => c.id));
  if (ids.size !== parsed.length) {
    throw new GoldenSetError('cases', 'case ids must be unique');
  }
  return {
    name: requireString(raw, 'name', '$'),
    version: requireString(raw, 'version', '$'),
    cases: parsed,
  };
}
