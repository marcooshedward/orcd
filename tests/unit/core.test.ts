import test from 'node:test';
import assert from 'node:assert/strict';

import { DigestParseError } from '../../src/common/index.ts';
import { parseDigestDocument, validateDigestDocument } from '../../src/core/index.ts';
import type { DigestDocument } from '../../src/core/types.ts';

function makeDocument(overrides: Partial<{ raw: string; id: string }> = {}): string {
  return overrides.raw ?? [
    '2026 Test Digest Issue',
    '',
    '更新时间：2026-09-24 21:24',
    '',
    '栏目：AI Builders Digest 主题：Test topic',
    '',
    '摘要',
    '',
    'A concise summary.',
    '',
    '正文',
    '',
    'A detailed paragraph.',
    '',
    'AI Builders Digest 今日热点快报',
    '',
    '一、国内时政',
    '',
    'First headline.',
    '｜来源：https://github.com/org/repo/blob/main/a.md?/GU2=z5B',
    '',
    'Second headline.',
    '｜来源：https://github.com/org/repo/commit/abcdef1234?/XYu=eB5',
    '',
  ].join('\n');
}

test('parseDigestDocument extracts metadata, sections and items in order', () => {
  const doc = parseDigestDocument(makeDocument(), 'sample-00001.md');
  assert.equal(doc.id, 'sample-00001.md');
  assert.deepEqual(doc.metadata, {
    title: '2026 Test Digest Issue',
    updatedAt: '2026-09-24 21:24',
    column: 'AI Builders Digest',
    topic: 'Test topic',
  });
  assert.deepEqual(doc.summary, ['A concise summary.']);
  assert.deepEqual(doc.body, ['A detailed paragraph.']);
  assert.deepEqual(doc.headings, { summary: 7, body: 11, digest: 15 });
  assert.equal(doc.items.length, 2);
  assert.equal(doc.items[0].line, 19);
  assert.equal(doc.items[0].headline, 'First headline.');
  assert.equal(doc.items[0].url.kind, 'blob');
  assert.equal(doc.items[1].url.kind, 'commit');

  const report = validateDigestDocument(doc);
  assert.equal(report.valid, true);
  assert.deepEqual(report.stats, {
    itemCount: 2,
    blobCount: 1,
    commitCount: 1,
    uniqueSourceCount: 2,
  });
});

test('parseDigestDocument normalizes CRLF input', () => {
  const doc = parseDigestDocument(makeDocument().replace(/\n/g, '\r\n'), 'crlf.md');
  assert.equal(doc.items.length, 2);
  assert.equal(validateDigestDocument(doc).valid, true);
});

test('parseDigestDocument rejects empty input, missing metadata and bad header order', () => {
  assert.throws(() => parseDigestDocument('', 'empty.md'), DigestParseError);
  assert.throws(() => parseDigestDocument('Title\n摘要\n正文\nAI Builders Digest 今日热点快报', 'no-meta.md'), DigestParseError);
  assert.throws(() => parseDigestDocument('更新时间：2026-09-24 21:24\nTitle\n栏目：AI Builders Digest 主题：T', 'order.md'), DigestParseError);
  assert.throws(() => parseDigestDocument('Title\n更新时间：2026-09-24 21:24\n栏目：AI Builders Digest', 'no-topic.md'), DigestParseError);
});

test('parseDigestDocument rejects missing or out-of-order sections', () => {
  assert.throws(() => parseDigestDocument('Title\n更新时间：2026-09-24 21:24\n栏目：AI Builders Digest 主题：T\n摘要', 'partial.md'), DigestParseError);
  const reversed = [
    'Title',
    '更新时间：2026-09-24 21:24',
    '栏目：AI Builders Digest 主题：T',
    '正文',
    '摘要',
    'AI Builders Digest 今日热点快报',
  ].join('\n');
  assert.throws(() => parseDigestDocument(reversed, 'reversed.md'), DigestParseError);
});

test('parseDigestDocument rejects orphan citations and unpaired headlines', () => {
  const orphan = makeDocument({ raw: [
    'Title',
    '更新时间：2026-09-24 21:24',
    '栏目：AI Builders Digest 主题：T',
    '摘要',
    'S',
    '正文',
    'B',
    'AI Builders Digest 今日热点快报',
    '｜来源：https://github.com/org/repo/blob/main/a.md',
  ].join('\n') });
  assert.throws(() => parseDigestDocument(orphan), /without a preceding headline/);

  const unpaired = makeDocument({ raw: [
    'Title',
    '更新时间：2026-09-24 21:24',
    '栏目：AI Builders Digest 主题：T',
    '摘要',
    'S',
    '正文',
    'B',
    'AI Builders Digest 今日热点快报',
    'A headline with no citation',
  ].join('\n') });
  assert.throws(() => parseDigestDocument(unpaired), /Headline without a citation/);
});

test('parseDigestDocument enforces size limits and strict URL policy', () => {
  assert.throws(() => parseDigestDocument('x'.repeat(100), 'big.md', { maxBytes: 10 }), /exceeds the maximum allowed size/);
  const badUrl = makeDocument({ raw: makeDocument().replace(
    'https://github.com/org/repo/blob/main/a.md?/GU2=z5B',
    'http://example.com/unsafe',
  ) });
  assert.throws(() => parseDigestDocument(badUrl), /disallowed host/);
  const lenient = parseDigestDocument(badUrl, 'lenient.md', { strictUrls: false });
  const report = validateDigestDocument(lenient);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some((issue) => issue.code === 'INVALID_URL'));
});

test('validateDigestDocument reports duplicates, bad timestamps and empty sections', () => {
  const raw = makeDocument({ raw: [
    'Title',
    '更新时间：not-a-date',
    '栏目：AI Builders Digest 主题：T',
    '摘要',
    '正文',
    'AI Builders Digest 今日热点快报',
    'Headline A',
    '｜来源：https://github.com/org/repo/blob/main/a.md',
    'Headline B',
    '｜来源：https://github.com/org/repo/blob/main/a.md',
    'Headline C',
    '｜来源：https://github.com/org/repo/tree/main/a.md',
  ].join('\n') });
  const doc: DigestDocument = parseDigestDocument(raw, 'invalid.md');
  const report = validateDigestDocument(doc);
  const codes = report.issues.map((issue) => issue.code);
  assert.equal(report.valid, false);
  assert.ok(codes.includes('INVALID_TIMESTAMP'));
  assert.ok(codes.includes('MISSING_SUMMARY'));
  assert.ok(codes.includes('MISSING_BODY'));
  assert.ok(codes.includes('DUPLICATE_SOURCE'));
  assert.ok(codes.includes('INVALID_URL'));
});
