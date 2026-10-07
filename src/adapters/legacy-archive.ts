/**
 * @module adapters/legacy-archive
 * @layer adapters
 * @responsibility Filesystem adapter for the flat `*.md` archive at repository root.
 * @imports common/*
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { DigestAdapterError } from '../common/errors.ts';
import { LEGACY_FILE_PATTERN, MAX_DOCUMENT_BYTES } from '../common/constants.ts';

/** One entry discovered in the legacy flat archive. */
export interface ArchiveEntry {
  readonly id: string;
  readonly path: string;
}

/** Default root directory containing the historical flat files. */
export const DEFAULT_ARCHIVE_DIR = resolve(import.meta.dirname, '../..');

/** List legacy issue files, sorted lexicographically for deterministic output. */
export async function listLegacyArchive(
  archiveDir: string = DEFAULT_ARCHIVE_DIR,
): Promise<ArchiveEntry[]> {
  let names: string[];
  try {
    names = await readdir(archiveDir, { withFileTypes: true }).then((entries) =>
      entries.filter((entry) => entry.isFile() && LEGACY_FILE_PATTERN.test(entry.name))
        .map((entry) => entry.name),
    );
  } catch (cause) {
    throw new DigestAdapterError('IO_ERROR', `Cannot read archive directory: ${archiveDir}`, {
      archiveDir,
      cause: String(cause),
    });
  }
  return names.sort().map((id) => ({ id, path: join(archiveDir, id) }));
}

/** Read one archive entry with a byte-size guard. */
export async function readLegacyEntry(
  entry: ArchiveEntry,
  maxBytes: number = MAX_DOCUMENT_BYTES,
): Promise<string> {
  if (!LEGACY_FILE_PATTERN.test(entry.id)) {
    throw new DigestAdapterError('INVALID_INPUT', `Not a legacy archive filename: ${entry.id}`, {
      id: entry.id,
    });
  }
  try {
    const content = await readFile(entry.path, 'utf8');
    if (Buffer.byteLength(content, 'utf8') > maxBytes) {
      throw new DigestAdapterError('INVALID_INPUT', `Archive entry exceeds size limit: ${entry.id}`, {
        id: entry.id,
        bytes: Buffer.byteLength(content, 'utf8'),
        limit: maxBytes,
      });
    }
    return content;
  } catch (cause) {
    if (cause instanceof DigestAdapterError) throw cause;
    throw new DigestAdapterError('IO_ERROR', `Cannot read archive entry: ${entry.id}`, {
      id: entry.id,
      path: entry.path,
      cause: String(cause),
    });
  }
}
