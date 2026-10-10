/**
 * @module core/parser
 * @layer core
 * @responsibility Pure parsing of digest markdown into a DigestDocument; no filesystem access.
 * @imports common/*
 */

import {
  FIELD_PREFIXES,
  MAX_DOCUMENT_BYTES,
  MAX_SOURCE_LINES,
  SECTION_HEADINGS,
  DIGEST_COLUMN,
} from '../common/constants.ts';
import { DigestParseError } from '../common/errors.ts';
import {
  diagnosticText,
  findFieldLine,
  findFieldValue,
  isBlank,
  splitLines,
  utf8ByteLength,
} from '../common/text.ts';
import { inspectSourceUrl, type SourceUrlInfo } from '../common/url.ts';
import type { DigestDocument, DigestItem, DigestMetadata } from './types.ts';

/** Parse options that can be tightened by callers without changing defaults. */
export interface ParseOptions {
  /** Maximum raw UTF-8 byte length; defaults to `MAX_DOCUMENT_BYTES`. */
  readonly maxBytes?: number;
  /** Require citation URLs to be valid allowed hosts; defaults to true. */
  readonly strictUrls?: boolean;
}

type SectionKey = 'summary' | 'body' | 'digest';

const SECTION_BY_HEADING: Readonly<Record<string, SectionKey>> = {
  [SECTION_HEADINGS.summary]: 'summary',
  [SECTION_HEADINGS.body]: 'body',
  [SECTION_HEADINGS.digest]: 'digest',
};

