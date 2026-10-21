/**
 * @module core/types
 * @layer core
 * @responsibility Domain model for a parsed digest issue and validation reports.
 * @imports common/url (type only)
 */

import type { ValidationErrorCode } from '../common/errors/codes.ts';
import type { SourceUrlKind } from '../common/url.ts';

/** A single headline plus its `｜来源：` citation. */
export interface DigestItem {
  /** 1-based line number of the headline in the normalized source. */
  readonly line: number;
  /** Headline text, trimmed. */
  readonly headline: string;
  /** Raw citation URL exactly as written in the document. */
  readonly source: string;
  /** Host and resource classification of the citation. */
  readonly url: Readonly<{ host: string; pathname: string; kind: SourceUrlKind }>;
}

/** Structured metadata extracted from the top of a digest issue. */
export interface DigestMetadata {
  readonly title: string;
  readonly updatedAt: string;
  readonly column: string;
  readonly topic: string;
}

/** Complete, deterministic representation of one digest markdown file. */
export interface DigestDocument {
  /** Origin identifier (filename or logical path), retained for diagnostics. */
  readonly id: string;
  readonly metadata: DigestMetadata;
  /** Paragraphs of the `摘要` section. */
  readonly summary: readonly string[];
  /** Paragraphs of the `正文` section. */
  readonly body: readonly string[];
  /** Ordered list of headline/citation pairs. */
  readonly items: readonly DigestItem[];
  /** 1-based line numbers of the fixed structural headings. */
  readonly headings: Readonly<{
    summary: number;
    body: number;
    digest: number;
  }>;
}

/** A single validation problem with a stable code and location. */
export interface ValidationIssue {
  readonly code: ValidationErrorCode;
  readonly message: string;
  readonly field?: string;
  readonly line?: number;
}

/** Aggregated validation outcome for a document. */
export interface ValidationReport {
  readonly valid: boolean;
  readonly issues: readonly ValidationIssue[];
  readonly stats: Readonly<{
    itemCount: number;
    blobCount: number;
    commitCount: number;
    uniqueSourceCount: number;
  }>;
}
