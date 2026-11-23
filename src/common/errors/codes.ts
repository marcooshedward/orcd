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
  | 'INTERNAL_ERROR'
  | 'TIMEOUT'
  | 'CANCELLED';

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
  TIMEOUT: {
    code: 'TIMEOUT', category: 'io', exitCode: 3, retryable: true,
    description: 'An operation exceeded its configured per-attempt deadline.',
  },
  CANCELLED: {
    code: 'CANCELLED', category: 'input', exitCode: 2, retryable: false,
    description: 'An operation was cancelled through an AbortSignal.',
  },
};

/** Ordered catalog of every validation issue code. */
export const VALIDATION_CODE_CATALOG: Readonly<Record<ValidationErrorCode, ValidationCodeDescriptor>> = {
  PARSE_ERROR: { code: 'PARSE_ERROR', field: 'document', description: 'Document could not be parsed.' },
  INVALID_TIMESTAMP: { code: 'INVALID_TIMESTAMP', field: 'metadata.updatedAt', description: '更新时间 does not match YYYY-MM-DD HH:mm.' },
  MISSING_TITLE: { code: 'MISSING_TITLE', field: 'metadata.title', description: 'Document title is blank.' },
  MISSING_SUMMARY: { code: 'MISSING_SUMMARY', field: 'summary', description: '摘要 section has no content.' },
  MISSING_BODY: { code: 'MISSING_BODY', field: 'body', description: '正文 section has no content.' },
  EMPTY_HEADLINE: { code: 'EMPTY_HEADLINE', field: 'items', description: 'Headline preceding a citation is empty.' },
  EMPTY_SOURCE: { code: 'EMPTY_SOURCE', field: 'items', description: 'Citation URL is empty.' },
  INVALID_URL: { code: 'INVALID_URL', field: 'items', description: 'Citation URL is disallowed or not a /blob/ or /commit/ resource.' },
  DUPLICATE_SOURCE: { code: 'DUPLICATE_SOURCE', field: 'items', description: 'Citation URL is duplicated.' },
};

/** All exception codes in catalog order. */
export const ERROR_CODES: readonly DigestErrorCode[] = Object.keys(ERROR_CODE_CATALOG) as DigestErrorCode[];

/** All validation codes in catalog order. */
export const VALIDATION_CODES: readonly ValidationErrorCode[] =
  Object.keys(VALIDATION_CODE_CATALOG) as ValidationErrorCode[];

/** Runtime guard for untrusted strings claiming to be an error code. */
export function isDigestErrorCode(value: string): value is DigestErrorCode {
  return Object.hasOwn(ERROR_CODE_CATALOG, value);
}

/** Runtime guard for untrusted strings claiming to be a validation issue code. */
export function isValidationErrorCode(value: string): value is ValidationErrorCode {
  return Object.hasOwn(VALIDATION_CODE_CATALOG, value);
}

/** Look up the descriptor for a code, falling back to `INTERNAL_ERROR`. */
export function getErrorDescriptor(code: DigestErrorCode): ErrorCodeDescriptor {
  return ERROR_CODE_CATALOG[code] ?? ERROR_CODE_CATALOG.INTERNAL_ERROR;
}

/** Map any thrown value to a stable CLI exit code. */
export function exitCodeForError(cause: unknown, fallback = 1): number {
  if (typeof cause === 'object' && cause !== null && 'code' in cause) {
    const { code } = cause as { code: unknown };
    if (typeof code === 'string' && isDigestErrorCode(code)) {
      return getErrorDescriptor(code).exitCode;
    }
  }
  return fallback;
}
