/**
 * @module common/text
 * @layer common
 * @responsibility Pure string helpers for normalizing and scanning digest markdown.
 * @imports None. This is a leaf module.
 */

import { MAX_DIAGNOSTIC_TEXT } from './constants.ts';

/** Strip UTF-8 BOM and normalize CRLF/CR line endings to LF. */
export function normalizeLineEndings(input: string): string {
  return input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

/** Split normalized text into lines without the trailing empty element. */
export function splitLines(input: string): string[] {
  const normalized = normalizeLineEndings(input);
  if (normalized === '') return [];
  const lines = normalized.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** True for empty or whitespace-only lines. */
