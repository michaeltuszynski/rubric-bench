# rubric-bench — agent guidance

Regression-testing library for LLM judges/graders. Part of the assessment-first learning
platform blog series (The Cloud Codex); sibling repo: `~/code/doerkit` (the platform that
consumes this).

## Rules

- The test suite must always pass **offline with no API key**. Real-LLM graders live behind
  the `Grader` interface; never make the core depend on a provider SDK.
- Zero runtime dependencies is deliberate. Propose any new dependency before adding it.
- Once blog posts cite numbers from committed artifacts under `examples/`, those files are
  frozen — never regenerate them casually (same rule as harness-loop).
- `verdict` vocabulary is fixed at `correct | partial | incorrect`. Widening it is a breaking
  change to every golden set; don't.

## Commands

- `npm test` — node:test via tsx, offline
- `npm run lint` / `npm run typecheck` / `npm run build`

## Roadmap anchors (blog series milestones)

- M3 / post 3: v0.1 — CLI (`rubric-bench run`, `rubric-bench diff`), Anthropic reference
  grader, HTML report, full intro-stats golden set (~50–80 cases), CI recipe.
- M4 / post 4: adversarial suite as first-class tag + attack-success-rate reporting.
- M5 / post 5: tone/leniency eval cases (feedbackMustMention + style checks).
