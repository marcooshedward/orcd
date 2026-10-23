/**
 * @module core/validator
 * @layer core
 * @responsibility Semantic checks and diagnostics over a parsed DigestDocument.
 * @imports common/*
 */

import { UPDATED_AT_PATTERN } from '../common/constants.ts';
import { DEFAULT_CONFIG } from '../common/config/defaults.ts';
import { VALIDATION_CODE_CATALOG } from '../common/errors/codes.ts';
import { ok, type Result } from '../common/errors/result.ts';
import { diagnosticText } from '../common/text.ts';
import { inspectSourceUrl } from '../common/url.ts';
import type { DigestDocument, ValidationIssue, ValidationReport } from './types.ts';

/** Validate a parsed document without throwing; collect every issue found. */
export function validateDigestDocument(doc: DigestDocument): ValidationReport {
  const issues: ValidationIssue[] = [];

  if (!UPDATED_AT_PATTERN.test(doc.metadata.updatedAt)) {
    issues.push({
      code: 'INVALID_TIMESTAMP',
      message: `Updated at "${diagnosticText(doc.metadata.updatedAt)}" is not YYYY-MM-DD HH:mm`,
      field: 'metadata.updatedAt',
      line: 3,
    });
  }
  if (doc.metadata.title.trim() === '') {
    issues.push({
      code: 'MISSING_TITLE',
      message: 'Document title is empty',
      field: 'metadata.title',
      line: 1,
    });
  }
  if (doc.summary.length === 0) {
    issues.push({
      code: 'MISSING_SUMMARY',
      message: 'Summary section has no content',
      field: 'summary',
      line: doc.headings.summary,
    });
  }
  if (doc.body.length === 0) {
    issues.push({
      code: 'MISSING_BODY',
      message: 'Body section has no content',
      field: 'body',
      line: doc.headings.body,
    });
  }

  const seenSources = new Set<string>();
  let blobCount = 0;
  let commitCount = 0;
  for (const item of doc.items) {
    if (item.headline === '') {
      issues.push({
        code: 'EMPTY_HEADLINE',
        message: 'Headline before citation is empty',
        field: 'items',
        line: item.line,
      });
    }
    if (item.source === '') {
      issues.push({
        code: 'EMPTY_SOURCE',
        message: 'Citation URL is empty',
        field: 'items',
        line: item.line + 1,
      });
      continue;
    }

    const info = inspectSourceUrl(item.source);
    if (info === null) {
      issues.push({
        code: 'INVALID_URL',
        message: `Citation URL is not an allowed HTTPS GitHub URL: ${diagnosticText(item.source)}`,
        field: 'items',
        line: item.line + 1,
      });
      continue;
    }
    if (info.kind === 'blob') blobCount += 1;
    else if (info.kind === 'commit') commitCount += 1;
    else {
      issues.push({
        code: 'INVALID_URL',
        message: 'Citation URL must point to a /blob/ or /commit/ resource',
        field: 'items',
        line: item.line + 1,
      });
    }

    if (seenSources.has(info.href)) {
      issues.push({
        code: 'DUPLICATE_SOURCE',
        message: `Duplicate citation: ${diagnosticText(info.href)}`,
        field: 'items',
        line: item.line + 1,
      });
    }
    seenSources.add(info.href);
  }

  return {
    valid: issues.length === 0,
    issues,
    stats: {
      itemCount: doc.items.length,
      blobCount,
      commitCount,
      uniqueSourceCount: seenSources.size,
    },
  };
}
