/**
 * @module common/validation/context
 * @layer common
 * @responsibility Composable validation context for nested fields and source locations.
 * @imports common/validation/errors
 */

import { InputValidationError, type ValidationErrorContext } from './errors.ts';

/** Immutable location state carried while validating nested structures. */
export class ValidationContext {
  readonly source?: string;
  readonly path: string;

  constructor(source?: string, path = '') {
    this.source = source;
    this.path = path;
  }

  /** Derive a child context addressing a nested property or array index. */
  child(segment: string | number): ValidationContext {
    const next = this.path === '' ? String(segment) : `${this.path}.${segment}`;
    return new ValidationContext(this.source, next);
  }

  /** Return the location payload expected by the reusable validators. */
  location(line?: number): { readonly path: string; readonly source?: string; readonly line?: number } {
    return {
      path: this.path,
      ...(this.source !== undefined ? { source: this.source } : {}),
      ...(line !== undefined ? { line } : {}),
    };
  }

  /** Build a locatable error relative to this context. */
  error(message: string, rule: ValidationErrorContext['rule'], expected: string, received: unknown, line?: number): InputValidationError {
    return new InputValidationError(message, {
      path: this.path,
      rule,
      expected,
      received: received === undefined ? 'undefined' : String(received),
      ...(this.source !== undefined ? { source: this.source } : {}),
      ...(line !== undefined ? { line } : {}),
    });
  }

  /** Rebase a caught validation error onto this context's path prefix. */
  attach(error: InputValidationError): InputValidationError {
    if (this.path === '' && this.source === undefined) return error;
    const prefixed = this.path === '' ? error : error.withPathPrefix(this.path);
    if (this.source === undefined) return prefixed;
    return new InputValidationError(prefixed.message, {
      path: prefixed.path,
      rule: prefixed.rule,
      expected: prefixed.expected,
      received: prefixed.received,
      source: this.source,
      ...(prefixed.line !== undefined ? { line: prefixed.line } : {}),
    });
  }
}
