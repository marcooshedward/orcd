import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DigestAdapterError, DigestError } from '../../src/common/index.ts';
import { listLegacyArchive, readLegacyEntry, formatIssue, formatReport } from '../../src/adapters/index.ts';
import { parseArguments, run } from '../../src/cli.ts';

