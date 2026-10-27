/**
 * @module core/parser
 * @layer core
 * @responsibility Pure parsing of digest markdown into a DigestDocument; no filesystem access.
 * @imports common/*
 */

import {
  FIELD_PREFIXES,
  SECTION_HEADINGS,
  DIGEST_COLUMN,
} from '../common/constants.ts';
import { DigestParseError } from '../common/errors/hierarchy.ts';
import {
  diagnosticText,
  findFieldLine,
  findFieldValue,
  isBlank,
  splitLines,
  utf8ByteLength,
} from '../common/text.ts';
import { err, ok, type Result } from '../common/errors/result.ts';
import { inspectSourceUrl, type SourceUrlInfo } from '../common/url.ts';
import { resolveParseOptions, type ParseOptions, type ResolvedParseOptions } from './contracts/index.ts';
import type { DigestDocument, DigestItem, DigestMetadata } from './types.ts';

/** Parse options that can be tightened by callers without changing defaults. */
export interface ParseOptions {
  /** Maximum raw UTF-8 byte length; defaults to `DEFAULT_CONFIG.maxDocumentBytes`. */
  readonly maxBytes?: number;
  /** Maximum citation lines; defaults to `DEFAULT_CONFIG.maxSourceLines`. */
  readonly maxSourceLines?: number;
  /** Maximum characters echoed in diagnostics; defaults to `DEFAULT_CONFIG.maxDiagnosticText`. */
  readonly maxDiagnosticText?: number;
  /** Require citation URLs to be valid allowed hosts; defaults to `DEFAULT_CONFIG.strictUrls`. */
  readonly strictUrls?: boolean;
}

/** Resolve parse options against the shared default configuration. */
export function resolveParseOptions(options: ParseOptions = {}): Required<ParseOptions> {
  return {
    maxBytes: options.maxBytes ?? DEFAULT_CONFIG.maxDocumentBytes,
    maxSourceLines: options.maxSourceLines ?? DEFAULT_CONFIG.maxSourceLines,
    maxDiagnosticText: options.maxDiagnosticText ?? DEFAULT_CONFIG.maxDiagnosticText,
    strictUrls: options.strictUrls ?? DEFAULT_CONFIG.strictUrls,
  };
}

type SectionKey = 'summary' | 'body' | 'digest';

const SECTION_BY_HEADING: Readonly<Record<string, SectionKey>> = {
  [SECTION_HEADINGS.summary]: 'summary',
  [SECTION_HEADINGS.body]: 'body',
  [SECTION_HEADINGS.digest]: 'digest',
};

function parseMetadata(lines: readonly string[], id: string, maxDiagnosticText: number): DigestMetadata {
  const titleLine = lines.findIndex((line) => !isBlank(line));
  if (titleLine === -1) {
    throw new DigestParseError('Document is empty', { id });
  }

  const updatedLine = findFieldLine(lines, FIELD_PREFIXES.updatedAt);
  const columnLine = findFieldLine(lines, FIELD_PREFIXES.column);
  if (updatedLine === -1 || columnLine === -1) {
    throw new DigestParseError('Missing required metadata header', {
      id,
      missingUpdatedAt: updatedLine === -1,
      missingColumn: columnLine === -1,
    }, 'MISSING_FIELD');
  }
  if (updatedLine <= titleLine || columnLine <= updatedLine) {
    throw new DigestParseError('Metadata must follow title in order', {
      id,
      titleLine: titleLine + 1,
      updatedLine,
      columnLine,
    }, 'INVALID_SECTION');
  }

  const columnText = findFieldValue(lines, FIELD_PREFIXES.column) ?? '';
  const topicMarker = FIELD_PREFIXES.topic;
  const topicIndex = columnText.indexOf(topicMarker);
  if (topicIndex === -1) {
    throw new DigestParseError('Column header is missing the topic marker', {
      id,
      line: columnLine,
      value: diagnosticText(columnText, maxDiagnosticText),
    }, 'MISSING_FIELD');
  }

  const column = columnText.slice(0, topicIndex).trim();
  const topic = columnText.slice(topicIndex + topicMarker.length).trim();
  if (!column.startsWith(DIGEST_COLUMN) || topic === '') {
    throw new DigestParseError('Column or topic value is invalid', {
      id,
      line: columnLine,
      column: diagnosticText(column, maxDiagnosticText),
      topic: diagnosticText(topic, maxDiagnosticText),
    }, 'MISSING_FIELD');
  }

  return {
    title: lines[titleLine].trim(),
    updatedAt: findFieldValue(lines, FIELD_PREFIXES.updatedAt) ?? '',
    column,
    topic,
  };
}

function parseItems(
  lines: readonly string[],
  startLine: number,
  id: string,
  options: Required<ParseOptions>,
): DigestItem[] {
  const items: DigestItem[] = [];
  let pendingHeadline: string | null = null;
  let pendingLine = -1;

  for (let index = startLine; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const line = lines[index];

    if (line.startsWith(FIELD_PREFIXES.source)) {
      if (pendingHeadline === null) {
        throw new DigestParseError('Citation line without a preceding headline', {
          id,
          line: lineNumber,
        }, 'INVALID_SOURCE');
      }
      const raw = line.slice(FIELD_PREFIXES.source.length).trim();
      const info: SourceUrlInfo | null = inspectSourceUrl(raw);
      if (options.strictUrls && info === null) {
        throw new DigestParseError('Citation URL is invalid or uses a disallowed host', {
          id,
          line: lineNumber,
          source: diagnosticText(raw, options.maxDiagnosticText),
        }, 'INVALID_URL');
      }
      items.push({
        line: pendingLine,
        headline: pendingHeadline,
        source: raw,
        url: info
          ? { host: info.host, pathname: info.pathname, kind: info.kind }
          : { host: '', pathname: '', kind: 'other' },
      });
      pendingHeadline = null;
      pendingLine = -1;
      if (items.length > options.maxSourceLines) {
        throw new DigestParseError('Document exceeds the maximum citation count', {
          id,
          limit: options.maxSourceLines,
        }, 'INVALID_SOURCE');
      }
      continue;
    }

    if (isBlank(line)) continue;
    pendingHeadline = line.trim();
    pendingLine = lineNumber;
  }

  if (pendingHeadline !== null) {
    throw new DigestParseError('Headline without a citation line', {
      id,
      line: pendingLine,
      headline: diagnosticText(pendingHeadline, options.maxDiagnosticText),
    }, 'INVALID_SOURCE');
  }

  return items;
}

/**
 * Parse a digest markdown text into a structured document.
 * Throws `DigestParseError` on malformed input; never touches the filesystem.
 */
export function parseDigestDocument(
  raw: string,
  id = 'inline',
  options: ParseOptions = {},
): DigestDocument {
  if (typeof raw !== 'string') {
    throw new DigestParseError('Input must be a string', { id });
  }

  const resolved = resolveParseOptions(options);
  const byteLength = utf8ByteLength(raw);
  if (byteLength > resolved.maxBytes) {
    throw new DigestParseError('Document exceeds the maximum allowed size', {
      id,
      bytes: byteLength,
      limit: resolved.maxBytes,
    });
  }

  const lines = splitLines(raw);
  const metadata = parseMetadata(lines, id, resolved.maxDiagnosticText);
  const headings: Record<SectionKey, number> = { summary: -1, body: -1, digest: -1 };
  const sectionParagraphs: Record<SectionKey, string[]> = {
    summary: [],
    body: [],
    digest: [],
  };

  let current: SectionKey | null = null;
  let buffer: string[] = [];
  const flush = (): void => {
    if (buffer.length > 0 && current !== null) {
      sectionParagraphs[current].push(buffer.join('\n').trim());
    }
    buffer = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    const recognized = SECTION_BY_HEADING[trimmed];
    if (recognized !== undefined) {
      flush();
      current = recognized;
      headings[recognized] = index + 1;
      continue;
    }
    if (current === 'summary' || current === 'body') {
      if (isBlank(line)) flush();
      else buffer.push(trimmed);
    }
  }
  flush();

  if (headings.summary === -1 || headings.body === -1 || headings.digest === -1) {
    throw new DigestParseError('Missing one or more required section headings', {
      id,
      summary: headings.summary,
      body: headings.body,
      digest: headings.digest,
    }, 'INVALID_SECTION');
  }
  if (!(headings.summary < headings.body && headings.body < headings.digest)) {
    throw new DigestParseError('Section headings are out of order', { id, headings }, 'INVALID_SECTION');
  }

  const items = parseItems(lines, headings.digest, id, resolved);

  return {
    id,
    metadata,
    summary: sectionParagraphs.summary,
    body: sectionParagraphs.body,
    items,
    headings: {
      summary: headings.summary,
      body: headings.body,
      digest: headings.digest,
    },
  };
}

/** Non-throwing counterpart to `parseDigestDocument` using the shared Result convention. */
export function tryParseDigestDocument(
  raw: string,
  id = 'inline',
  options: ParseOptions = {},
): Result<DigestDocument, DigestParseError> {
  try {
    return ok(parseDigestDocument(raw, id, options));
  } catch (cause) {
    if (cause instanceof DigestParseError) return err(cause);
    return err(new DigestParseError('Unexpected parse failure', { id }, 'INTERNAL_ERROR', cause));
  }
}
