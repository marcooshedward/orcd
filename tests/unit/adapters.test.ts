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
