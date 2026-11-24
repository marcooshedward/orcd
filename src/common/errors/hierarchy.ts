/**
 * @module common/errors/hierarchy
 * @layer common
 * @responsibility Typed exception hierarchy shared by config, core and adapters.
 * @imports common/errors/codes
 */

import type { DigestErrorCode } from './codes.ts';

/**
 * Base class for every expected failure in the toolkit.
 * Carries a stable code, structured details and a JSON-serializable shape.
 */
export class DigestError extends Error {
  readonly code: DigestErrorCode;
  readonly details: Readonly<Record<string, unknown>>;
  readonly cause?: unknown;

  constructor(
    code: DigestErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>> = {},
    cause?: unknown,
  ) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = new.target.name;
    this.code = code;
    this.details = details;
    if (cause !== undefined) this.cause = cause;
    Error.captureStackTrace?.(this, new.target);
  }

  /** Return a plain object suitable for structured CLI output or tests. */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      details: this.details,
    };
  }

  /** Build a new instance of the same class with merged diagnostic details. */
  withDetails(extra: Readonly<Record<string, unknown>>): DigestError {
    return new DigestError(this.code, this.message, { ...this.details, ...extra }, this.cause);
  }
}

/** Raised when raw content cannot be interpreted as a digest issue. */
export class DigestParseError extends DigestError {
  constructor(
    message: string,
    details: Readonly<Record<string, unknown>> = {},
    code: DigestErrorCode = 'INVALID_INPUT',
    cause?: unknown,
  ) {
    super(code, message, details, cause);
  }
}

/** Raised when a parsed document violates a structural or citation invariant. */
export class DigestValidationError extends DigestError {
  constructor(
    code: DigestErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>> = {},
    cause?: unknown,
  ) {
    super(code, message, details, cause);
  }
}

/** Raised by adapters when the external filesystem or legacy layout misbehaves. */
export class DigestAdapterError extends DigestError {
  constructor(
    code: DigestErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>> = {},
    cause?: unknown,
  ) {
    super(code, message, details, cause);
  }
}

/** Raised when environment-based configuration is malformed or out of range. */
export class DigestConfigError extends DigestError {
  constructor(message: string, details: Readonly<Record<string, unknown>> = {}, cause?: unknown) {
    super('CONFIG_ERROR', message, details, cause);
  }
}

/** Raised when an unknown failure is normalized at a layer boundary. */
export class DigestInternalError extends DigestError {
  constructor(message: string, details: Readonly<Record<string, unknown>> = {}, cause?: unknown) {
    super('INTERNAL_ERROR', message, details, cause);
  }
}

/** Runtime type guard for the shared exception hierarchy. */
export function isDigestError(cause: unknown): cause is DigestError {
  return cause instanceof DigestError;
}

/** Normalize any thrown value into a `DigestError` without losing its identity. */
export function toDigestError(cause: unknown, message = 'Unexpected internal error'): DigestError {
  if (cause instanceof DigestError) return cause;
  return new DigestInternalError(message, { cause: String(cause) }, cause);
}
