import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DigestAdapterError, DigestError } from '../../src/common/index.ts';
import { listLegacyArchive, readLegacyEntry, formatIssue, formatReport } from '../../src/adapters/index.ts';
import { parseArguments, run } from '../../src/cli.ts';

const SAMPLE = [
  '2026 Test Digest Issue',
  '',
  '更新时间：2026-09-24 21:24',
  '',
  '栏目：AI Builders Digest 主题：Test topic',
  '',
  '摘要',
  '',
  'Summary text.',
  '',
  '正文',
  '',
  'Body text.',
  '',
  'AI Builders Digest 今日热点快报',
  '',
  '一、国内时政',
  '',
  'Headline.',
  '｜来源：https://github.com/org/repo/blob/main/a.md',
].join('\n');

test('legacy archive adapter lists and reads only matching flat files', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'orcd-adapters-'));
  t.after(async () => { await rm(dir, { recursive: true, force: true }); });

  await writeFile(join(dir, 'zzzzz-99999.md'), SAMPLE, 'utf8');
  await writeFile(join(dir, 'aaaaa-00001.md'), SAMPLE, 'utf8');
  await writeFile(join(dir, 'README.md'), 'docs', 'utf8');
  await writeFile(join(dir, 'not-matching.txt'), 'ignored', 'utf8');

  const entries = await listLegacyArchive(dir);
  assert.deepEqual(entries.map((e) => e.id), ['aaaaa-00001.md', 'zzzzz-99999.md']);
  assert.equal(await readLegacyEntry(entries[0]), SAMPLE);
  await assert.rejects(() => readLegacyEntry({ id: 'README.md', path: join(dir, 'README.md') }), DigestAdapterError);
  await assert.rejects(() => readLegacyEntry(entries[0], 10), DigestAdapterError);
  await assert.rejects(() => listLegacyArchive(join(dir, 'missing')), DigestAdapterError);
});

test('formatIssue and formatReport produce deterministic text', () => {
  assert.equal(formatIssue({ code: 'INVALID_URL', message: 'bad', line: 4, field: 'items' }), 'INVALID_URL:4 [items]: bad');
  const text = formatReport('a.md', {
    valid: true,
    issues: [],
    stats: { itemCount: 1, blobCount: 1, commitCount: 0, uniqueSourceCount: 1 },
  });
  assert.equal(text, 'a.md: OK (1 items, 1 blob, 0 commit, 1 unique sources)');
});

test('parseArguments validates commands and options', () => {
  assert.deepEqual(parseArguments(['catalog', '--dir', '/tmp/x']).command, 'catalog');
  assert.equal(parseArguments(['validate', 'aaaaa-00001.md']).target, 'aaaaa-00001.md');
  assert.throws(() => parseArguments(['unknown']), DigestAdapterError);
  assert.throws(() => parseArguments(['catalog', '--dir']), DigestAdapterError);
  assert.throws(() => parseArguments(['catalog', '--bogus']), DigestAdapterError);
  assert.throws(() => parseArguments(['catalog', 'a.md', 'b.md']), DigestAdapterError);
});

test('CLI catalog, doc and validate run against a temporary archive', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'orcd-cli-'));
  t.after(async () => { await rm(dir, { recursive: true, force: true }); });
  await writeFile(join(dir, 'aaaaa-00001.md'), SAMPLE, 'utf8');

  const logs: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => { logs.push(args.map(String).join(' ')); };
  t.after(() => { console.log = original; });

  assert.equal(await run(['catalog', '--dir', dir]), 0);
  assert.deepEqual(logs, ['aaaaa-00001.md']);

  logs.length = 0;
  assert.equal(await run(['validate', '--dir', dir]), 0);
  assert.match(logs[0], /^aaaaa-00001\.md: OK \(1 items/);

  logs.length = 0;
  assert.equal(await run(['doc', '--dir', dir, 'aaaaa-00001.md']), 0);
  assert.equal(JSON.parse(logs[0]).metadata.title, '2026 Test Digest Issue');

  await assert.rejects(() => run(['validate', '--dir', dir, 'missing.md']), /No matching legacy archive entry/);
});
