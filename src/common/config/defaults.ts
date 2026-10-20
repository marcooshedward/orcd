/**
 * @module common/config/defaults
 * @layer common
 * @responsibility Default configuration values and environment variable names.
 * @imports common/constants
 */

import { resolve } from 'node:path';
import { MAX_DIAGNOSTIC_TEXT, MAX_DOCUMENT_BYTES, MAX_SOURCE_LINES } from '../constants.ts';

/** Supported log verbosity levels, ordered from least to most verbose. */
export type LogLevel = 'silent' | 'error' | 'warn' | 'info' | 'debug';

/** Supported structured log renderings. */
export type LogFormat = 'text' | 'json';

/** Fully resolved runtime configuration for one toolkit invocation. */
export interface DigestConfig {
  /** Directory containing the flat historical `*.md` archive. */
  readonly archiveDir: string;
  /** Maximum raw UTF-8 bytes accepted for a single document. */
  readonly maxDocumentBytes: number;
  /** Maximum citation lines accepted in a single document. */
  readonly maxSourceLines: number;
  /** Maximum characters echoed back in diagnostics. */
  readonly maxDiagnosticText: number;
  /** Whether citation URLs must be valid allowed HTTPS links during parsing. */
  readonly strictUrls: boolean;
  /** Minimum severity emitted by the shared logger. */
  readonly logLevel: LogLevel;
  /** Rendering style used by the shared logger. */
  readonly logFormat: LogFormat;
}

/** Environment variable names read by `loadConfig`. */
export const CONFIG_ENV_KEYS = {
  archiveDir: 'ORCD_ARCHIVE_DIR',
  maxDocumentBytes: 'ORCD_MAX_DOCUMENT_BYTES',
  maxSourceLines: 'ORCD_MAX_SOURCE_LINES',
  maxDiagnosticText: 'ORCD_MAX_DIAGNOSTIC_TEXT',
  strictUrls: 'ORCD_STRICT_URLS',
  logLevel: 'ORCD_LOG_LEVEL',
  logFormat: 'ORCD_LOG_FORMAT',
} as const;

/** All recognized environment variable names. */
export const CONFIG_ENV_KEY_LIST: readonly string[] = Object.values(CONFIG_ENV_KEYS);

/** Hard upper bounds accepted for numeric settings. */
export const CONFIG_LIMITS = {
  maxDocumentBytes: { min: 1, max: 16 * 1024 * 1024 },
  maxSourceLines: { min: 1, max: 100_000 },
  maxDiagnosticText: { min: 8, max: 1024 },
} as const;

/** Immutable default configuration used when no environment overrides are present. */
export const DEFAULT_CONFIG: DigestConfig = Object.freeze({
  archiveDir: resolve(import.meta.dirname, '../../..'),
  maxDocumentBytes: MAX_DOCUMENT_BYTES,
  maxSourceLines: MAX_SOURCE_LINES,
  maxDiagnosticText: MAX_DIAGNOSTIC_TEXT,
  strictUrls: true,
  logLevel: 'info',
  logFormat: 'text',
});
