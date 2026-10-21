/**
 * @module common/errors
 * @layer common
 * @responsibility Public barrel for the unified error codes, hierarchy and result convention.
 * @imports common/errors/*
 */

/** Stable error codes surfaced by CLI, adapters and tests. */
export type DigestErrorCode =
  | 'INVALID_INPUT'
  | 'MISSING_FIELD'
  | 'INVALID_SECTION'
  | 'INVALID_SOURCE'
  | 'INVALID_URL'
  | 'DUPLICATE_SOURCE'
  | 'IO_ERROR'
  | 'NOT_FOUND';

/** Base class for every expected failure in the toolkit. */
export class DigestError extends Error {
  readonly code: DigestErrorCode;
  readonly details: Readonly<Record<string, unknown>>;

  constructor(
    code: DigestErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>> = {},
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, new.target);
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      details: this.details,
    };
  }
}

/** Raised when raw content cannot be interpreted as a digest issue. */
export class DigestParseError extends DigestError {
  constructor(message: string, details: Readonly<Record<string, unknown>> = {}) {
    super('INVALID_INPUT', message, details);
  }
}

/** Raised when a parsed document violates a structural or citation invariant. */
export class DigestValidationError extends DigestError {
  constructor(
    code: DigestErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>> = {},
  ) {
    super(code, message, details);
  }
}

/** Raised by adapters when the external filesystem or legacy layout misbehaves. */
export class DigestAdapterError extends DigestError {
  constructor(
    code: DigestErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>> = {},
  ) {
    super(code, message, details);
  }
}
