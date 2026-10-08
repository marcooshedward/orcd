/**
 * @module adapters/report
 * @layer adapters
 * @responsibility Presentation of validation outcomes as plain-text reports.
 * @imports core types (type only)
 */

import type { ValidationIssue, ValidationReport } from '../core/types.ts';

/** Render a single issue as a deterministic, greppable line. */
export function formatIssue(issue: ValidationIssue): string {
  const location = issue.line !== undefined ? `:${issue.line}` : '';
  const field = issue.field !== undefined ? ` [${issue.field}]` : '';
  return `${issue.code}${location}${field}: ${issue.message}`;
}

/** Render a full report for one document or an entire archive. */
export function formatReport(label: string, report: ValidationReport): string {
  const lines = [
    `${label}: ${report.valid ? 'OK' : 'FAIL'} (${report.stats.itemCount} items, ` +
      `${report.stats.blobCount} blob, ${report.stats.commitCount} commit, ` +
      `${report.stats.uniqueSourceCount} unique sources)`,
    ...report.issues.map(formatIssue),
  ];
  return lines.join('\n');
}
