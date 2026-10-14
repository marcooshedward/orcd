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

function parseMetadata(lines: readonly string[], id: string): DigestMetadata {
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
    });
  }
  if (updatedLine <= titleLine || columnLine <= updatedLine) {
    throw new DigestParseError('Metadata must follow title in order', {
      id,
      titleLine: titleLine + 1,
      updatedLine,
      columnLine,
    });
  }

  const columnText = findFieldValue(lines, FIELD_PREFIXES.column) ?? '';
  const topicMarker = FIELD_PREFIXES.topic;
  const topicIndex = columnText.indexOf(topicMarker);
  if (topicIndex === -1) {
    throw new DigestParseError('Column header is missing the topic marker', {
      id,
      line: columnLine,
      value: diagnosticText(columnText),
    });
  }

  const column = columnText.slice(0, topicIndex).trim();
  const topic = columnText.slice(topicIndex + topicMarker.length).trim();
  if (!column.startsWith(DIGEST_COLUMN) || topic === '') {
    throw new DigestParseError('Column or topic value is invalid', {
      id,
      line: columnLine,
      column: diagnosticText(column),
      topic: diagnosticText(topic),
    });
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
  strictUrls: boolean,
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
        });
      }
      const raw = line.slice(FIELD_PREFIXES.source.length).trim();
      const info: SourceUrlInfo | null = inspectSourceUrl(raw);
      if (strictUrls && info === null) {
        throw new DigestParseError('Citation URL is invalid or uses a disallowed host', {
          id,
          line: lineNumber,
          source: diagnosticText(raw),
        });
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
      if (items.length > MAX_SOURCE_LINES) {
        throw new DigestParseError('Document exceeds the maximum citation count', {
          id,
          limit: MAX_SOURCE_LINES,
        });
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
      headline: diagnosticText(pendingHeadline),
    });
  }

  return items;
}
