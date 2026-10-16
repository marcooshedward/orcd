import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DigestAdapterError,
  DigestError,
  DigestParseError,
  DigestValidationError,
  diagnosticText,
  findAllFieldLines,
  findFieldLine,
  findFieldValue,
  inspectSourceUrl,
  isAllowedSourceUrl,
  isBlank,
  normalizeLineEndings,
  splitLines,
  utf8ByteLength,
} from '../../src/common/index.ts';

test('normalizeLineEndings strips BOM and converts CRLF/CR to LF', () => {
  assert.equal(normalizeLineEndings('\uFEFFa\r\nb\rc'), 'a\nb\nc');
  assert.equal(normalizeLineEndings(''), '');
});

test('splitLines handles empty text and trailing newline', () => {
  assert.deepEqual(splitLines(''), []);
  assert.deepEqual(splitLines('a\nb\n'), ['a', 'b']);
  assert.deepEqual(splitLines('a\r\nb'), ['a', 'b']);
});
