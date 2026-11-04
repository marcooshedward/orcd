/**
 * @module core/contracts/options
 * @layer core/contracts
 * @responsibility Public parsing and validation option contract with shared defaults.
 * @imports common/config, common/errors
 */

import { CONFIG_LIMITS, DEFAULT_CONFIG, type DigestConfig } from '../../common/config/defaults.ts';
import { DigestConfigError } from '../../common/errors/hierarchy.ts';
import { err, ok, type Result } from '../../common/errors/result.ts';
import { assertBoolean, assertNumber, InputValidationError } from '../../common/validation/index.ts';

/** Parse options that can be tightened by callers without changing defaults. */
export interface ParseOptions {
  /** Maximum raw UTF-8 byte length; defaults to `DEFAULT_CONFIG.maxDocumentBytes`. */
  readonly maxBytes?: number;
  /** Maximum citation lines; defaults to `DEFAULT_CONFIG.maxSourceLines`. */
  readonly maxSourceLines?: number;
  /** Maximum characters echoed in diagnostics; defaults to `DEFAULT_CONFIG.maxDiagnosticText`. */
  readonly maxDiagnosticText?: number;
  /** Require citation URLs to be valid allowed hosts; defaults to `DEFAULT_CONFIG.strictUrls`. */
  readonly strictUrls?: boolean;
}

/** Fully resolved parse options. */
export interface ResolvedParseOptions {
  readonly maxBytes: number;
  readonly maxSourceLines: number;
  readonly maxDiagnosticText: number;
  readonly strictUrls: boolean;
}

/** Resolve parse options against the shared default configuration. */
export function resolveParseOptions(options: ParseOptions = {}): ResolvedParseOptions {
  return {
    maxBytes: options.maxBytes ?? DEFAULT_CONFIG.maxDocumentBytes,
    maxSourceLines: options.maxSourceLines ?? DEFAULT_CONFIG.maxSourceLines,
    maxDiagnosticText: options.maxDiagnosticText ?? DEFAULT_CONFIG.maxDiagnosticText,
    strictUrls: options.strictUrls ?? DEFAULT_CONFIG.strictUrls,
  };
}

/** Derive parse options from a fully resolved runtime configuration. */
export function parseOptionsFromConfig(config: DigestConfig): ResolvedParseOptions {
  return {
    maxBytes: config.maxDocumentBytes,
    maxSourceLines: config.maxSourceLines,
    maxDiagnosticText: config.maxDiagnosticText,
    strictUrls: config.strictUrls,
  };
}

/** Validate explicit numeric options; non-throwing counterpart to option resolution. */
export function checkParseOptions(options: ParseOptions): Result<ResolvedParseOptions, DigestConfigError> {
  const resolved = resolveParseOptions(options);
  const numeric: readonly [string, number][] = [
    ['maxBytes', resolved.maxBytes],
    ['maxSourceLines', resolved.maxSourceLines],
    ['maxDiagnosticText', resolved.maxDiagnosticText],
  ];
  for (const [name, value] of numeric) {
    if (!Number.isSafeInteger(value) || value < 1) {
      return err(new DigestConfigError(`Invalid parse option ${name}: must be a positive integer`, { name, value }));
    }
  }
  if (typeof resolved.strictUrls !== 'boolean') {
    return err(new DigestConfigError('Invalid parse option strictUrls: must be a boolean', { name: 'strictUrls' }));
  }
  return ok(resolved);
}
