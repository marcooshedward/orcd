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

/** Validate explicit options and throw a locatable `InputValidationError` on failure. */
export function validateParseOptions(options: ParseOptions = {}): ResolvedParseOptions {
  const resolved = resolveParseOptions(options);
  const numeric: readonly [keyof ResolvedParseOptions, number, { readonly min: number; readonly max: number }][] = [
    ['maxBytes', resolved.maxBytes, CONFIG_LIMITS.maxDocumentBytes],
    ['maxSourceLines', resolved.maxSourceLines, CONFIG_LIMITS.maxSourceLines],
    ['maxDiagnosticText', resolved.maxDiagnosticText, CONFIG_LIMITS.maxDiagnosticText],
  ];
  for (const [name, value, bounds] of numeric) {
    assertNumber(value, { path: name, source: 'parseOptions' }, {
      integer: true,
      min: bounds.min,
      max: bounds.max,
      expected: `an integer between ${bounds.min} and ${bounds.max}`,
    });
  }
  assertBoolean(resolved.strictUrls, { path: 'strictUrls', source: 'parseOptions' });
  return resolved;
}

/** Validate explicit numeric options; non-throwing counterpart to option resolution. */
export function checkParseOptions(options: ParseOptions): Result<ResolvedParseOptions, DigestConfigError> {
  try {
    return ok(validateParseOptions(options));
  } catch (cause) {
    if (!(cause instanceof InputValidationError)) throw cause;
    return err(new DigestConfigError(cause.message, {
      ...cause.details,
      name: cause.path,
    }));
  }
  return ok(resolved);
}
