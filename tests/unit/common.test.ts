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

test('utf8ByteLength counts multibyte characters and diagnosticText truncates', () => {
  assert.equal(utf8ByteLength('中文'), 6);
  assert.equal(diagnosticText('  a\n  b  '), 'a b');
  assert.ok(diagnosticText('x'.repeat(300), 10).length <= 10);
});

test('inspectSourceUrl enforces HTTPS and GitHub allowlist', () => {
  const info = inspectSourceUrl('https://github.com/org/repo/blob/main/file.md?/ab=cd');
  assert.equal(info?.host, 'github.com');
  assert.equal(info?.kind, 'blob');
  assert.equal(inspectSourceUrl('https://github.com/org/repo/commit/abc123')?.kind, 'commit');
  assert.equal(inspectSourceUrl('https://github.com/org/repo/tree/main')?.kind, 'other');
  assert.equal(isAllowedSourceUrl('http://github.com/org/repo/blob/main/a'), false);
  assert.equal(isAllowedSourceUrl('https://evil.example/blob/main/a'), false);
  assert.equal(isAllowedSourceUrl('https://github.com/a b'), false);
  assert.equal(isAllowedSourceUrl('not-a-url'), false);
  assert.equal(isAllowedSourceUrl(''), false);
});

test('error hierarchy preserves code, details and JSON shape', () => {
  const parse = new DigestParseError('bad', { line: 2 });
  const validation = new DigestValidationError('INVALID_URL', 'bad url');
  const adapter = new DigestAdapterError('IO_ERROR', 'cannot read');
  assert.ok(parse instanceof DigestError);
  assert.equal(parse.name, 'DigestParseError');
  assert.equal(parse.code, 'INVALID_INPUT');
  assert.deepEqual(parse.toJSON().details, { line: 2 });
  assert.equal(validation.code, 'INVALID_URL');
  assert.equal(adapter.code, 'IO_ERROR');
});
