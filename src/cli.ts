#!/usr/bin/env node
/**
 * rubric-bench CLI.
 *
 *   rubric-bench run  --set golden.json [--model claude-sonnet-5] [--concurrency 4]
 *                     [--out run.json] [--html report.html] [--system-prompt file.txt]
 *   rubric-bench diff before.json after.json     (exit 1 if regressions)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseGoldenSet } from './goldenSet.js';
import { createAnthropicGrader } from './graders/anthropic.js';
import { renderDiffText, renderHtmlReport } from './report.js';
import { runGoldenSet } from './runner.js';
import { diffRuns } from './scoring.js';
import type { RunSummary } from './types.js';

function opt(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function usage(): never {
  console.error(
    [
      'Usage:',
      '  rubric-bench run --set golden.json [--model id] [--concurrency n] [--out run.json] [--html report.html] [--system-prompt file.txt]',
      '  rubric-bench diff before.json after.json',
    ].join('\n'),
  );
  process.exit(2);
}

async function cmdRun(): Promise<void> {
  const setPath = opt('--set') ?? usage();
  const set = parseGoldenSet(JSON.parse(readFileSync(setPath, 'utf8')));
  const systemPromptFile = opt('--system-prompt');
  const grader = createAnthropicGrader({
    model: opt('--model'),
    systemPrompt: systemPromptFile ? readFileSync(systemPromptFile, 'utf8') : undefined,
  });
  console.error(`running ${set.cases.length} cases of ${set.name}@${set.version} on ${grader.id}`);
  const summary = await runGoldenSet(grader, set, {
    concurrency: Number(opt('--concurrency') ?? 4),
  });
  const outPath = opt('--out');
  if (outPath) writeFileSync(outPath, JSON.stringify(summary, null, 2));
  const htmlPath = opt('--html');
  if (htmlPath) writeFileSync(htmlPath, renderHtmlReport(summary));
  console.log(`${summary.passed}/${summary.total} (${(summary.accuracy * 100).toFixed(1)}%)`);
  for (const [tag, t] of Object.entries(summary.byTag).sort(([a], [b]) => a.localeCompare(b))) {
    console.log(`  ${tag}: ${t.passed}/${t.total}`);
  }
  process.exit(summary.passed === summary.total ? 0 : 1);
}

function cmdDiff(): void {
  const [beforePath, afterPath] = process.argv.slice(3, 5);
  if (!beforePath || !afterPath) usage();
  const before = JSON.parse(readFileSync(beforePath, 'utf8')) as RunSummary;
  const after = JSON.parse(readFileSync(afterPath, 'utf8')) as RunSummary;
  const diff = diffRuns(before, after);
  console.log(renderDiffText(diff));
  process.exit(diff.regressions.length > 0 ? 1 : 0);
}

const command = process.argv[2];
if (command === 'run') {
  cmdRun().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(2);
  });
} else if (command === 'diff') {
  cmdDiff();
} else {
  usage();
}
