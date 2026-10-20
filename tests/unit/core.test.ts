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
