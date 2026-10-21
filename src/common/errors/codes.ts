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
export const ERROR_CODE_CATALOG: Readonly<Record<DigestErrorCode, ErrorCodeDescriptor>> = {
  INVALID_INPUT: {
    code: 'INVALID_INPUT', category: 'input', exitCode: 2, retryable: false,
    description: 'Arguments, raw content or an archive filename violate the expected input contract.',
  },
  CONFIG_ERROR: {
    code: 'CONFIG_ERROR', category: 'config', exitCode: 2, retryable: false,
    description: 'An environment configuration value is unknown, malformed or out of range.',
  },
  MISSING_FIELD: {
    code: 'MISSING_FIELD', category: 'structure', exitCode: 1, retryable: false,
    description: 'A required metadata line or citation line is absent.',
  },
  INVALID_SECTION: {
    code: 'INVALID_SECTION', category: 'structure', exitCode: 1, retryable: false,
    description: 'Required section headings are missing or appear out of order.',
  },
  INVALID_SOURCE: {
    code: 'INVALID_SOURCE', category: 'reference', exitCode: 1, retryable: false,
    description: 'A citation line has no matching headline or exceeds the configured limit.',
  },
  INVALID_URL: {
    code: 'INVALID_URL', category: 'reference', exitCode: 1, retryable: false,
    description: 'A citation URL is not an allowed HTTPS GitHub /blob/ or /commit/ link.',
  },
  DUPLICATE_SOURCE: {
    code: 'DUPLICATE_SOURCE', category: 'reference', exitCode: 1, retryable: false,
    description: 'The same normalized citation URL appears more than once in a document.',
  },
  IO_ERROR: {
    code: 'IO_ERROR', category: 'io', exitCode: 3, retryable: true,
    description: 'The archive directory or an entry could not be read from the filesystem.',
  },
  NOT_FOUND: {
    code: 'NOT_FOUND', category: 'io', exitCode: 4, retryable: false,
    description: 'No archive entry matched the requested identifier.',
  },
  INTERNAL_ERROR: {
    code: 'INTERNAL_ERROR', category: 'internal', exitCode: 1, retryable: false,
    description: 'An unexpected exception was normalized into the shared error model.',
  },
};
