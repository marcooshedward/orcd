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
