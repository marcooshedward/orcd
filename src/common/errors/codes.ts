/**
 * @module common/errors/codes
 * @layer common
 * @responsibility Canonical error-code catalog, categories and process exit codes.
 * @imports None. This is a leaf module.
 */

/** Stable machine-readable codes raised by exceptions across all layers. */
export type DigestErrorCode =
  | 'INVALID_INPUT'
  | 'CONFIG_ERROR'
  | 'MISSING_FIELD'
  | 'INVALID_SECTION'
  | 'INVALID_SOURCE'
  | 'INVALID_URL'
  | 'DUPLICATE_SOURCE'
  | 'IO_ERROR'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

/** Stable codes emitted inside non-throwing `ValidationReport.issues`. */
export type ValidationErrorCode =
  | 'PARSE_ERROR'
  | 'INVALID_TIMESTAMP'
  | 'MISSING_TITLE'
  | 'MISSING_SUMMARY'
  | 'MISSING_BODY'
  | 'EMPTY_HEADLINE'
  | 'EMPTY_SOURCE'
  | 'INVALID_URL'
  | 'DUPLICATE_SOURCE';

/** Broad classification used by callers to decide how to react to a failure. */
export type ErrorCategory = 'input' | 'config' | 'structure' | 'reference' | 'io' | 'internal';

/** Single authoritative description of an error code. */
export interface ErrorCodeDescriptor {
  readonly code: DigestErrorCode;
  readonly category: ErrorCategory;
  /** Suggested CLI exit status when this error terminates a command. */
  readonly exitCode: number;
  readonly retryable: boolean;
  readonly description: string;
}

/** Single authoritative description of a validation issue code. */
export interface ValidationCodeDescriptor {
  readonly code: ValidationErrorCode;
  readonly field: string;
  readonly description: string;
}

/** Ordered catalog of every `DigestErrorCode`. */
