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

/**
 * Raised when an input violates a documented boundary contract.
 * Always carries enough context (`path`, `rule`, `expected`, `received`) to locate the fault.
 */
export class InputValidationError extends DigestError {
  readonly path: string;
  readonly rule: ValidationRule;
  readonly expected: string;
  readonly received: string;
  readonly source?: string;
  readonly line?: number;

  constructor(message: string, context: ValidationErrorContext) {
    const details: Record<string, unknown> = {
      path: context.path,
      rule: context.rule,
      expected: context.expected,
      received: context.received,
      ...(context.source !== undefined ? { source: context.source } : {}),
      ...(context.line !== undefined ? { line: context.line } : {}),
    };
    super('INVALID_INPUT', message, details);
    this.name = 'InputValidationError';
    this.path = context.path;
    this.rule = context.rule;
    this.expected = context.expected;
    this.received = context.received;
    if (context.source !== undefined) this.source = context.source;
    if (context.line !== undefined) this.line = context.line;
  }

  /** Return a plain object with the locatable validation context. */
  override toJSON(): InputValidationErrorJSON {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      details: { ...this.details } as InputValidationErrorJSON['details'],
    };
  }

  /** Build a copy whose path is prefixed with `prefix` (e.g. while unwinding nested fields). */
  withPathPrefix(prefix: string): InputValidationError {
    return new InputValidationError(this.message, {
      path: prefix === '' ? this.path : `${prefix}.${this.path}`,
      rule: this.rule,
      expected: this.expected,
      received: this.received,
      ...(this.source !== undefined ? { source: this.source } : {}),
      ...(this.line !== undefined ? { line: this.line } : {}),
    });
  }
}

/** Produce a short, whitespace-normalized representation of an arbitrary value. */
export function describeReceived(value: unknown, max = INVALID_VALUE_TEXT_LIMIT): string {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  let text: string;
  if (typeof value === 'string') text = JSON.stringify(value.slice(0, max * 2));
  else if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') text = String(value);
  else if (typeof value === 'function') text = `[Function ${value.name || 'anonymous'}]`;
  else if (Array.isArray(value)) text = `[Array(${value.length})]`;
  else {
    try {
      text = JSON.stringify(value) ?? Object.prototype.toString.call(value);
    } catch {
      text = Object.prototype.toString.call(value);
    }
  }
  return diagnosticText(text, max || MAX_DIAGNOSTIC_TEXT);
}

/** Format a validation error as a single greppable diagnostic line with its location. */
export function formatValidationError(error: InputValidationError): string {
  const location = error.path === '' ? '<root>' : error.path;
  const source = error.source !== undefined ? ` (${error.source})` : '';
  const line = error.line !== undefined ? `:${error.line}` : '';
  return `[${error.rule}] ${location}${line}${source}: ${error.message} ` +
    `(expected ${error.expected}, received ${error.received})`;
}
