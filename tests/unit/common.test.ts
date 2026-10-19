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

test('field helpers locate line numbers and trimmed values', () => {
  const lines = splitLines('title\n\n更新时间：2026-09-24 21:24\n栏目：AI Builders Digest 主题：T\n｜来源：https://github.com/a/b\n｜来源：https://github.com/c/d');
  assert.equal(isBlank(lines[1]), true);
  assert.equal(findFieldLine(lines, '更新时间：'), 3);
  assert.equal(findFieldLine(lines, '缺少：'), -1);
  assert.equal(findFieldValue(lines, '更新时间：'), '2026-09-24 21:24');
  assert.equal(findFieldValue(lines, '缺少：'), null);
  assert.deepEqual(findAllFieldLines(lines, '｜来源：'), [5, 6]);
});
