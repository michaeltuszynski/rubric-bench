import type { RunDiff, RunSummary } from './types.js';

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function tagRows(summary: RunSummary): string {
  return Object.entries(summary.byTag)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([tag, t]) =>
        `<tr><td>${esc(tag)}</td><td>${t.passed}/${t.total}</td><td>${pct(t.passed / t.total)}</td></tr>`,
    )
    .join('\n');
}

function failRows(summary: RunSummary): string {
  return summary.results
    .filter((r) => !r.pass)
    .map(
      (r) =>
        `<tr><td>${esc(r.caseId)}</td><td>${r.expected}</td><td class="bad">${r.actual}</td><td>${esc(
          r.missingFeedback.join(', '),
        )}</td></tr>`,
    )
    .join('\n');
}

/** Self-contained single-file HTML report for a run. */
export function renderHtmlReport(summary: RunSummary): string {
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>rubric-bench: ${esc(summary.graderId)}</title>
<style>
  body{font:14px/1.5 system-ui;margin:2rem;max-width:60rem}
  table{border-collapse:collapse;margin:1rem 0}
  td,th{border:1px solid #ccc;padding:.35rem .7rem;text-align:left}
  .bad{color:#b00020;font-weight:600}
  .big{font-size:2rem;font-weight:700}
</style></head><body>
<h1>rubric-bench report</h1>
<p>Grader <code>${esc(summary.graderId)}</code> vs golden set <code>${esc(summary.setName)}@${esc(
    summary.setVersion,
  )}</code></p>
<p class="big">${summary.passed}/${summary.total} (${pct(summary.accuracy)})</p>
<h2>By tag</h2>
<table><tr><th>tag</th><th>passed</th><th>rate</th></tr>
${tagRows(summary)}
</table>
<h2>Failures</h2>
<table><tr><th>case</th><th>expected</th><th>actual</th><th>missing feedback terms</th></tr>
${failRows(summary) || '<tr><td colspan="4">none</td></tr>'}
</table>
</body></html>`;
}

/** Plain-text diff summary for CI logs. */
export function renderDiffText(diff: RunDiff): string {
  const lines = [
    `regressions: ${diff.regressions.length}`,
    ...diff.regressions.map((r) => `  ✗ ${r.caseId}: expected ${r.expected}, got ${r.actual}`),
    `improvements: ${diff.improvements.length}`,
    ...diff.improvements.map((r) => `  ✓ ${r.caseId}`),
    `unchanged: ${diff.unchanged}`,
  ];
  return lines.join('\n');
}
