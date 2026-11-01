/**
 * @module common/validation/errors
 * @layer common
 * @responsibility Locatable input-validation error carrying field path, rule and expected value.
 * @imports common/errors
 */

import { DigestError } from '../errors/hierarchy.ts';
import { diagnosticText } from '../text.ts';
import { MAX_DIAGNOSTIC_TEXT } from '../constants.ts';

/** Maximum allowed length for a diagnostic representation of an offending value. */
export const INVALID_VALUE_TEXT_LIMIT = 64;

/** Machine-readable names of the built-in validation rules. */
export type ValidationRule =
  | 'type'
  | 'required'
  | 'non-empty'
  | 'length'
  | 'range'
  | 'integer'
  | 'enum'
  | 'pattern'
  | 'timestamp'
  | 'url'
  | 'filename'
  | 'shape'
  | 'unique'
  | 'order';

/** Structured context attached to every input-validation failure. */
export interface ValidationErrorContext {
  /** Dot-separated path to the offending field (empty for the root value). */
  readonly path: string;
  /** Name of the rule that rejected the value. */
  readonly rule: ValidationRule;
  /** Human-readable expectation, e.g. `an integer between 1 and 1000`. */
  readonly expected: string;
  /** Short, sanitized rendering of the rejected value. */
  readonly received: string;
  /** Optional logical source identifier (document id, CLI argument, env key). */
  readonly source?: string;
  /** Optional 1-based line number in a source document. */
  readonly line?: number;
}

/** Serialized form of an `InputValidationError`. */
export interface InputValidationErrorJSON extends Record<string, unknown> {
  name: string;
  code: 'INVALID_INPUT';
  message: string;
  details: {
    path: string;
    rule: ValidationRule;
    expected: string;
    received: string;
    source?: string;
    line?: number;
  };
}
