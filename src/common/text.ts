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
export function isBlank(line: string): boolean {
  return line.trim().length === 0;
}

/** Return the 1-based line number of the first line matching `prefix`, or -1. */
export function findFieldLine(lines: readonly string[], prefix: string): number {
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].startsWith(prefix)) return i + 1;
  }
  return -1;
}

/** Return the trimmed value following `prefix`, or null when absent. */
export function findFieldValue(lines: readonly string[], prefix: string): string | null {
  for (const line of lines) {
    if (line.startsWith(prefix)) return line.slice(prefix.length).trim();
  }
  return null;
}

/** Return every 1-based line number starting with `prefix`. */
export function findAllFieldLines(lines: readonly string[], prefix: string): number[] {
  const matches: number[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].startsWith(prefix)) matches.push(i + 1);
  }
  return matches;
}

/** UTF-8 byte length of a string, used for input size guards. */
export function utf8ByteLength(input: string): number {
  return Buffer.byteLength(input, 'utf8');
}

/** Shorten user-supplied text before embedding it in an error message. */
export function diagnosticText(input: string, max = MAX_DIAGNOSTIC_TEXT): string {
  const compact = input.replace(/\s+/g, ' ').trim();
  return compact.length <= max ? compact : `${compact.slice(0, max - 1)}…`;
}
