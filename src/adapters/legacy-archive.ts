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
