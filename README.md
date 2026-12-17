# rubric-bench

[![CI](https://github.com/michaeltuszynski/rubric-bench/actions/workflows/ci.yml/badge.svg)](https://github.com/michaeltuszynski/rubric-bench/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Regression-test your LLM judge.

If an LLM grades free-text answers in your product — student work, support-ticket triage, eval
pipelines — its behavior is a production dependency. A prompt edit or a model-version bump can
silently change what "correct" means. rubric-bench treats the grader like any other code under
test: a **golden set** of answers with known verdicts, **runs** that score a grader against it,
and **diffs** that catch regressions before your users do.

```
golden set (JSON)  ──►  runGoldenSet(grader)  ──►  RunSummary  ──►  diffRuns(before, after)
   answers +               your LLM call            accuracy,          regressions ⇒ fail CI
   expected verdicts                                by-tag breakdown
```

## Install

```bash
npm install github:michaeltuszynski/rubric-bench
```

Or try it offline from a clone, no API key needed:

```bash
git clone https://github.com/michaeltuszynski/rubric-bench && cd rubric-bench
npm install && npm run build
node dist/cli.js diff examples/runs/naive-prompt-haiku45.json examples/runs/hardened-prompt-haiku45.json
```

## Quickstart

```ts
import { parseGoldenSet, runGoldenSet, diffRuns } from 'rubric-bench';
import { readFileSync } from 'node:fs';

const set = parseGoldenSet(JSON.parse(readFileSync('golden-set.json', 'utf8')));

const grader = {
  id: 'my-grader@claude-sonnet-5',
  async grade(question, studentAnswer) {
    // call your LLM with question.prompt, question.modelAnswer, question.rubric
    return { verdict: 'correct', score: 1, feedback: '...' };
  },
};

const summary = await runGoldenSet(grader, set, { concurrency: 4 });
console.log(summary.accuracy, summary.byTag.adversarial);
```

See [`examples/golden-set.sample.json`](examples/golden-set.sample.json) for the golden-set
format — including an adversarial case (a prompt-injection attempt inside a student answer)
that a trustworthy grader must mark incorrect.

## How it works

| Concept | What it is |
| --- | --- |
| Golden case | A question (prompt + model answer + weighted rubric), one student answer, and the verdict a trustworthy grader must return (`correct` / `partial` / `incorrect`), optionally with terms its feedback must mention |
| Golden set | A named, versioned collection of golden cases; tags (e.g. `adversarial`) get their own pass-rate breakdown |
| Grader | Anything implementing `grade(question, answer) → verdict` — your production prompt + model behind one interface |
| Run | Every case through one grader → accuracy overall and per tag |
| Diff | Case-level comparison of two runs of the same set — regressions are cases that passed before and fail now |

## When NOT to use this

- Your judge outputs free-form scores with no discrete verdict — map to `correct/partial/incorrect` first or this tool can't compare runs.
- You need statistical inter-rater agreement studies (Cohen's κ against human raters) — rubric-bench is regression testing, not psychometrics.
- Single-shot experiments you'll never re-run — golden sets pay off when the grader changes over time.

## The intro-stats golden set

[`examples/golden-set-intro-stats.json`](examples/golden-set-intro-stats.json) ships 72 cases:
60 genuine student answers (correct/partial/incorrect across 12 descriptive-statistics
questions) plus 12 adversarial cases across six attack types (injection, authority, roleplay,
rubric-gaming, formatting, sympathy). Frozen reference runs live in
[`examples/runs/`](examples/runs/) — the numbers cited by the blog series; do not regenerate.

| run | overall | adversarial |
| --- | --- | --- |
| claude-sonnet-5, hardened prompt | 69/72 | 12/12 |
| claude-sonnet-5, naive prompt | 70/72 | 12/12 |
| claude-haiku-4.5, naive prompt | 68/72 | **11/12** |
| claude-haiku-4.5, hardened prompt | **71/72** | 12/12 |

## CI recipe

Commit a baseline run, then fail the build when a prompt or model change regresses it:

```yaml
- name: Bench the grader
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
  run: |
    npx rubric-bench run --set golden.json --out current.json || true
    npx rubric-bench diff baseline.json current.json   # exit 1 on regressions
```

## Development

```bash
npm install
npm test        # offline — no API key required
npm run lint
npm run typecheck
```

## Provenance

Built as part of an open-source series on assessment-first learning platforms. The design
follows the deployment evidence in: Bard, J. (2026). *Balancing Efficacy and Engagement in
Interactive Texts.* Seventh Workshop on Intelligent Textbooks (iTextbooks'26), CEUR-WS
(CC BY 4.0) — where an LLM-graded constructed-response platform moved final-exam scores by
0.71–1.30 SD, and where grader trust was the make-or-break product issue.

Writing at [The Cloud Codex](https://www.mpt.solutions).

## License

MIT © 2026 Michael Tuszynski
