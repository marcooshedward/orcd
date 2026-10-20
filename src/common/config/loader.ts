/**
 * @module common/config/loader
 * @layer common
 * @responsibility Validated environment configuration loading with defaults.
 * @imports common/config/defaults, common/errors, common/text
 */

import { resolve } from 'node:path';
import {
  CONFIG_ENV_KEYS,
  CONFIG_LIMITS,
  DEFAULT_CONFIG,
  type DigestConfig,
  type LogFormat,
  type LogLevel,
} from './defaults.ts';
import { DigestConfigError } from '../errors/hierarchy.ts';
import { err, ok, type Result } from '../errors/result.ts';
import { diagnosticText } from '../text.ts';

/** Environment-like mapping; injectable for deterministic tests. */
export type ConfigSource = Readonly<Record<string, string | undefined>>;

const LOG_LEVELS: readonly LogLevel[] = ['silent', 'error', 'warn', 'info', 'debug'];
const LOG_FORMATS: readonly LogFormat[] = ['text', 'json'];
const BOOLEAN_TRUE = new Set(['1', 'true', 'yes', 'on']);
const BOOLEAN_FALSE = new Set(['0', 'false', 'no', 'off']);

function reason(key: string, raw: string, expectation: string): DigestConfigError {
  return new DigestConfigError(
    `Invalid configuration ${key}: ${diagnosticText(raw)} (expected ${expectation})`,
    { key, value: diagnosticText(raw) },
  );
}

/** Parse a bounded positive integer setting; rejects floats, NaN and out-of-range values. */
export function parseIntegerSetting(
  raw: string | undefined,
  key: string,
  bounds: { readonly min: number; readonly max: number },
  fallback: number,
): Result<number, DigestConfigError> {
  if (raw === undefined || raw.trim() === '') return ok(fallback);
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return err(reason(key, trimmed, 'a positive integer'));
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < bounds.min || value > bounds.max) {
    return err(reason(key, trimmed, `an integer between ${bounds.min} and ${bounds.max}`));
  }
  return ok(value);
}

/** Parse a boolean setting, accepting `1/true/yes/on` and `0/false/no/off` (case-insensitive). */
export function parseBooleanSetting(
  raw: string | undefined,
  key: string,
  fallback: boolean,
): Result<boolean, DigestConfigError> {
  if (raw === undefined || raw.trim() === '') return ok(fallback);
  const normalized = raw.trim().toLowerCase();
  if (BOOLEAN_TRUE.has(normalized)) return ok(true);
  if (BOOLEAN_FALSE.has(normalized)) return ok(false);
  return err(reason(key, raw, 'true/false, 1/0, yes/no or on/off'));
}

/** Parse an enumeration setting against a fixed allowlist. */
export function parseEnumSetting<T extends string>(
  raw: string | undefined,
  key: string,
  allowed: readonly T[],
  fallback: T,
): Result<T, DigestConfigError> {
  if (raw === undefined || raw.trim() === '') return ok(fallback);
  const normalized = raw.trim().toLowerCase();
  if ((allowed as readonly string[]).includes(normalized)) return ok(normalized as T);
  return err(reason(key, raw, `one of: ${allowed.join(', ')}`));
}

/** Parse and resolve a filesystem path setting; empty values fall back to the default. */
export function parsePathSetting(
  raw: string | undefined,
  key: string,
  fallback: string,
): Result<string, DigestConfigError> {
  if (raw === undefined || raw.trim() === '') return ok(fallback);
  const trimmed = raw.trim();
  if (trimmed.includes('\0')) return err(reason(key, trimmed, 'a valid filesystem path'));
  return ok(resolve(trimmed));
}

/**
 * Load and validate the runtime configuration from an environment-like object.
 * All errors are returned as a `DigestConfigError` via the shared `Result` convention.
 */
export function loadConfig(source: ConfigSource = process.env): Result<DigestConfig, DigestConfigError> {
  const archiveDir = parsePathSetting(source[CONFIG_ENV_KEYS.archiveDir], CONFIG_ENV_KEYS.archiveDir, DEFAULT_CONFIG.archiveDir);
  if (!archiveDir.ok) return archiveDir;

  const maxDocumentBytes = parseIntegerSetting(
    source[CONFIG_ENV_KEYS.maxDocumentBytes], CONFIG_ENV_KEYS.maxDocumentBytes,
    CONFIG_LIMITS.maxDocumentBytes, DEFAULT_CONFIG.maxDocumentBytes,
  );
  if (!maxDocumentBytes.ok) return maxDocumentBytes;

  const maxSourceLines = parseIntegerSetting(
    source[CONFIG_ENV_KEYS.maxSourceLines], CONFIG_ENV_KEYS.maxSourceLines,
    CONFIG_LIMITS.maxSourceLines, DEFAULT_CONFIG.maxSourceLines,
  );
  if (!maxSourceLines.ok) return maxSourceLines;

  const maxDiagnosticText = parseIntegerSetting(
    source[CONFIG_ENV_KEYS.maxDiagnosticText], CONFIG_ENV_KEYS.maxDiagnosticText,
    CONFIG_LIMITS.maxDiagnosticText, DEFAULT_CONFIG.maxDiagnosticText,
  );
  if (!maxDiagnosticText.ok) return maxDiagnosticText;

  const strictUrls = parseBooleanSetting(source[CONFIG_ENV_KEYS.strictUrls], CONFIG_ENV_KEYS.strictUrls, DEFAULT_CONFIG.strictUrls);
  if (!strictUrls.ok) return strictUrls;

  const logLevel = parseEnumSetting(source[CONFIG_ENV_KEYS.logLevel], CONFIG_ENV_KEYS.logLevel, LOG_LEVELS, DEFAULT_CONFIG.logLevel);
  if (!logLevel.ok) return logLevel;

  const logFormat = parseEnumSetting(source[CONFIG_ENV_KEYS.logFormat], CONFIG_ENV_KEYS.logFormat, LOG_FORMATS, DEFAULT_CONFIG.logFormat);
  if (!logFormat.ok) return logFormat;

  return ok({
    archiveDir: archiveDir.value,
    maxDocumentBytes: maxDocumentBytes.value,
    maxSourceLines: maxSourceLines.value,
    maxDiagnosticText: maxDiagnosticText.value,
    strictUrls: strictUrls.value,
    logLevel: logLevel.value,
    logFormat: logFormat.value,
  });
}

/** Load configuration and throw `DigestConfigError` on invalid values (CLI convenience). */
export function loadConfigOrThrow(source: ConfigSource = process.env): DigestConfig {
  const result = loadConfig(source);
  if (!result.ok) throw result.error;
  return result.value;
}
