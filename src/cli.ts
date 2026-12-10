#!/usr/bin/env node
/**
 * @module cli
 * @layer entrypoint
 * @responsibility Thin command-line entrypoint wiring adapters to core logic.
 * @imports adapters, core, common
 */

import { DEFAULT_ARCHIVE_DIR, listLegacyArchive, readLegacyEntry, formatReport } from './adapters/index.ts';
import { parseDigestDocument, validateDigestDocument } from './core/index.ts';
import { DigestAdapterError, DigestError } from './common/index.ts';

/** Supported commands. */
export type CommandName = 'catalog' | 'validate' | 'doc';

/** Parse and validate CLI arguments without relying on external parsers. */
export function parseArguments(argv: readonly string[]): {
  command: CommandName;
  archiveDir: string;
  target?: string;
} {
  const [command, ...rest] = argv;
  if (command !== 'catalog' && command !== 'validate' && command !== 'doc') {
    throw new DigestAdapterError('INVALID_INPUT', 'Usage: node src/cli.ts <catalog|validate|doc> [--dir <path>] [id]');
  }

  let archiveDir = DEFAULT_ARCHIVE_DIR;
  let target: string | undefined;
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--dir') {
      const value = rest[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new DigestError('INVALID_INPUT', '--dir requires a path argument');
      }
      archiveDir = value;
      i += 1;
    } else if (arg.startsWith('--')) {
      throw new DigestError('INVALID_INPUT', `Unknown option: ${arg}`);
    } else if (target === undefined) {
      target = arg;
    } else {
      throw new DigestError('INVALID_INPUT', `Unexpected positional argument: ${arg}`);
    }
  }
  return { command, archiveDir, target };
}

/** Execute the CLI and return a process exit code. */
export async function run(argv: readonly string[]): Promise<number> {
  const { command, archiveDir, target } = parseArguments(argv);
  const entries = await listLegacyArchive(archiveDir);
  const selected = target
    ? entries.filter((entry) => entry.id === target)
    : entries;

  if (selected.length === 0) {
    throw new DigestError('NOT_FOUND', `No matching legacy archive entry for: ${target ?? '(none)'}`, {
      target: target ?? null,
      archiveDir,
    });
  }

  if (command === 'catalog') {
    for (const entry of selected) {
      console.log(entry.id);
    }
    return 0;
  }

  let failures = 0;
  for (const entry of selected) {
    const raw = await readLegacyEntry(entry);
    if (command === 'doc') {
      const doc = parseDigestDocument(raw, entry.id);
      console.log(JSON.stringify({
        id: doc.id,
        metadata: doc.metadata,
        summary: doc.summary,
        body: doc.body,
        items: doc.items,
        headings: doc.headings,
      }, null, 2));
      continue;
    }
    try {
      const doc = parseDigestDocument(raw, entry.id);
      const report = validateDigestDocument(doc);
      if (!report.valid) failures += 1;
      console.log(formatReport(entry.id, report));
    } catch (cause) {
      failures += 1;
      const message = cause instanceof DigestError ? cause.message : String(cause);
      console.log(formatReport(entry.id, {
        valid: false,
        issues: [{ code: 'PARSE_ERROR', message }],
        stats: { itemCount: 0, blobCount: 0, commitCount: 0, uniqueSourceCount: 0 },
      }));
    }
  }
  return failures > 0 ? 1 : 0;
}

const isMain = process.argv[1] !== undefined &&
  import.meta.filename === process.argv[1];

if (isMain) {
  run(process.argv.slice(2))
    .then((code) => { process.exitCode = code; })
    .catch((cause: unknown) => {
      console.error(cause instanceof DigestError ? JSON.stringify(cause.toJSON()) : String(cause));
      process.exitCode = 1;
    });
}
