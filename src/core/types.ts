/**
 * @module core/types
 * @layer core
 * @responsibility Domain model for a parsed digest issue and validation reports.
 * @imports common/url (type only)
 */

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
