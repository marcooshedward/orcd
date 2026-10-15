#!/usr/bin/env node
/**
 * @module cli
 * @layer entrypoint
 * @responsibility Thin command-line entrypoint wiring adapters to core logic.
 * @imports adapters, core, common
 */

import { DEFAULT_ARCHIVE_DIR, listLegacyArchive, readLegacyEntry, formatReport } from './adapters/index.ts';
import { parseDigestDocument, validateDigestDocument } from './core/index.ts';
import { DigestError } from './common/index.ts';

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
    throw new DigestError('INVALID_INPUT', 'Usage: node src/cli.ts <catalog|validate|doc> [--dir <path>] [id]');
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
