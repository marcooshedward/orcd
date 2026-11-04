/**
 * @module common/validation/validators
 * @layer common
 * @responsibility Reusable boundary validators that fail with locatable `InputValidationError`.
 * @imports common/constants, common/errors, common/text, common/url, common/validation/errors
 */

import {
  LEGACY_FILE_PATTERN,
  UPDATED_AT_PATTERN,
} from '../constants.ts';
import { err, ok, type Result } from '../errors/result.ts';
import { diagnosticText } from '../text.ts';
import { inspectSourceUrl, type SourceUrlInfo } from '../url.ts';
import {
  describeReceived,
  InputValidationError,
  type ValidationRule,
} from './errors.ts';

/** Location metadata attached to every validation failure. */
export interface ValidationLocation {
  readonly path?: string;
  readonly source?: string;
  readonly line?: number;
}

/** Boundary constraints for string values. */
export interface StringBounds {
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly pattern?: RegExp;
  readonly expected?: string;
  readonly trim?: boolean;
  readonly allowEmpty?: boolean;
}

/** Boundary constraints for numeric values. */
export interface NumberBounds {
  readonly min?: number;
  readonly max?: number;
  readonly integer?: boolean;
  readonly expected?: string;
}

/** Boundary constraints for array values. */
export interface ArrayBounds {
  readonly minItems?: number;
  readonly maxItems?: number;
  readonly unique?: boolean;
  readonly expected?: string;
}

function contextOf(location: ValidationLocation, rule: ValidationRule, expected: string, received: unknown): ConstructorParameters<typeof InputValidationError>[1] {
  return {
    path: location.path ?? '',
    rule,
    expected,
    received: describeReceived(received),
    ...(location.source !== undefined ? { source: location.source } : {}),
    ...(location.line !== undefined ? { line: location.line } : {}),
  };
}

/** Reject `null` and `undefined` for any required input. */
export function requireValue<T>(value: T | null | undefined, location: ValidationLocation = {}): T {
  if (value === null || value === undefined) {
    throw new InputValidationError('Required value is missing', contextOf(location, 'required', 'a non-null value', value));
  }
  return value;
}

/** Validate that a value is a string, with optional length and pattern constraints. */
export function assertString(value: unknown, location: ValidationLocation = {}, bounds: StringBounds = {}): string {
  requireValue(value, location);
  if (typeof value !== 'string') {
    throw new InputValidationError('Value must be a string', contextOf(location, 'type', 'a string', value));
  }
  const text = bounds.trim === false ? value : value.trim();
  const min = bounds.minLength ?? (bounds.allowEmpty === true ? 0 : 1);
  const max = bounds.maxLength;
  if (text.length < min) {
    throw new InputValidationError(
      `String is shorter than the minimum length of ${min}`,
      contextOf(location, 'length', bounds.expected ?? `a string of at least ${min} character(s)`, text),
    );
  }
  if (max !== undefined && text.length > max) {
    throw new InputValidationError(
      `String exceeds the maximum length of ${max}`,
      contextOf(location, 'length', bounds.expected ?? `a string of at most ${max} character(s)`, text),
    );
  }
  if (bounds.pattern !== undefined && !bounds.pattern.test(text)) {
    throw new InputValidationError(
      'String does not match the required format',
      contextOf(location, 'pattern', bounds.expected ?? `a string matching ${bounds.pattern}`, text),
    );
  }
  return text;
}

/** Validate a finite number within inclusive bounds; optionally require an integer. */
export function assertNumber(value: unknown, location: ValidationLocation = {}, bounds: NumberBounds = {}): number {
  requireValue(value, location);
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InputValidationError('Value must be a finite number', contextOf(location, 'type', 'a finite number', value));
  }
  if (bounds.integer === true && !Number.isSafeInteger(value)) {
    throw new InputValidationError('Value must be a safe integer', contextOf(location, 'integer', 'a safe integer', value));
  }
  const min = bounds.min;
  const max = bounds.max;
  if (min !== undefined && value < min) {
    throw new InputValidationError(
      `Value is below the minimum of ${min}`,
      contextOf(location, 'range', bounds.expected ?? `a number >= ${min}`, value),
    );
  }
  if (max !== undefined && value > max) {
    throw new InputValidationError(
      `Value is above the maximum of ${max}`,
      contextOf(location, 'range', bounds.expected ?? `a number <= ${max}`, value),
    );
  }
  return value;
}

/** Validate a boolean flag. */
export function assertBoolean(value: unknown, location: ValidationLocation = {}): boolean {
  requireValue(value, location);
  if (typeof value !== 'boolean') {
    throw new InputValidationError('Value must be a boolean', contextOf(location, 'type', 'a boolean', value));
  }
  return value;
}

/** Validate membership in a fixed allowlist (enumeration). */
export function assertEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  location: ValidationLocation = {},
): T {
  requireValue(value, location);
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw new InputValidationError(
      'Value is not an allowed option',
      contextOf(location, 'enum', `one of: ${allowed.join(', ')}`, value),
    );
  }
  return value as T;
}

/** Validate an array with optional length and uniqueness constraints. */
export function assertArray<T>(value: unknown, location: ValidationLocation = {}, bounds: ArrayBounds = {}): T[] {
  requireValue(value, location);
  if (!Array.isArray(value)) {
    throw new InputValidationError('Value must be an array', contextOf(location, 'type', 'an array', value));
  }
  const min = bounds.minItems ?? 0;
  const max = bounds.maxItems;
  if (value.length < min) {
    throw new InputValidationError(
      `Array has fewer than ${min} item(s)`,
      contextOf(location, 'length', bounds.expected ?? `at least ${min} item(s)`, value),
    );
  }
  if (max !== undefined && value.length > max) {
    throw new InputValidationError(
      `Array has more than ${max} item(s)`,
      contextOf(location, 'length', bounds.expected ?? `at most ${max} item(s)`, value),
    );
  }
  if (bounds.unique === true) {
    const seen = new Set<unknown>();
    for (let i = 0; i < value.length; i += 1) {
      const key = typeof value[i] === 'string' ? value[i] : JSON.stringify(value[i]);
      if (seen.has(key)) {
        throw new InputValidationError('Array contains duplicate entries', contextOf(
          { ...location, path: `${location.path ?? ''}[${i}]` },
          'unique',
          'distinct entries',
          value[i],
        ));
      }
      seen.add(key);
    }
  }
  return value as T[];
}

/** Validate a plain record and optionally require specific keys to exist. */
export function assertRecord(
  value: unknown,
  location: ValidationLocation = {},
  requiredKeys: readonly string[] = [],
): Record<string, unknown> {
  requireValue(value, location);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InputValidationError('Value must be an object', contextOf(location, 'type', 'a plain object', value));
  }
  const record = value as Record<string, unknown>;
  for (const key of requiredKeys) {
    if (!Object.hasOwn(record, key) || record[key] === undefined || record[key] === null) {
      throw new InputValidationError('Required object property is missing', contextOf(
        { ...location, path: `${location.path ?? ''}.${key}`.replace(/^\./, '') },
        'required',
        `property "${key}"`,
        record[key],
      ));
    }
  }
  return record;
}

/** Validate `YYYY-MM-DD HH:mm` and reject impossible calendar dates/times. */
export function assertTimestamp(value: unknown, location: ValidationLocation = {}): string {
  const text = assertString(value, location, {
    pattern: UPDATED_AT_PATTERN,
    expected: 'a timestamp in YYYY-MM-DD HH:mm format',
  });
  const [datePart, timePart] = text.split(' ');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  const calendar = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const valid = calendar.getUTCFullYear() === year &&
    calendar.getUTCMonth() === month - 1 &&
    calendar.getUTCDate() === day &&
    calendar.getUTCHours() === hour &&
    calendar.getUTCMinutes() === minute;
  if (!valid) {
    throw new InputValidationError('Timestamp is not a valid calendar date/time', contextOf(
      location, 'timestamp', 'a real calendar date in YYYY-MM-DD HH:mm format', text,
    ));
  }
  return text;
}

/** Validate an allowed HTTPS GitHub citation URL and return its normalized facts. */
export function assertSourceUrl(value: unknown, location: ValidationLocation = {}): SourceUrlInfo {
  const text = assertString(value, location, { expected: 'a non-empty HTTPS GitHub citation URL' });
  const info = inspectSourceUrl(text);
  if (info === null) {
    throw new InputValidationError('Citation URL is malformed or uses a disallowed host', contextOf(
      location, 'url', 'an HTTPS github.com URL without whitespace', text,
    ));
  }
  if (info.kind === 'other') {
    throw new InputValidationError('Citation URL must point to a /blob/ or /commit/ resource', contextOf(
      location, 'url', 'a GitHub /blob/ or /commit/ URL', text,
    ));
  }
  return info;
}

/** Validate a legacy archive filename against `LEGACY_FILE_PATTERN`. */
export function assertLegacyFilename(value: unknown, location: ValidationLocation = {}): string {
  return assertString(value, location, {
    pattern: LEGACY_FILE_PATTERN,
    expected: 'a legacy archive filename matching [a-z]{5}-[0-9]{5}.md',
  });
}

/** Validate a strictly ascending sequence of 1-based line numbers. */
export function assertAscendingLines(
  values: readonly number[],
  location: ValidationLocation = {},
): readonly number[] {
  assertArray(values, location, { minItems: 1 });
  for (let i = 0; i < values.length; i += 1) {
    assertNumber(values[i], { ...location, path: `${location.path ?? ''}[${i}]` }, { min: 1, integer: true });
    if (i > 0 && values[i] <= values[i - 1]) {
      throw new InputValidationError('Line numbers are not strictly ascending', contextOf(
        { ...location, path: `${location.path ?? ''}[${i}]` },
        'order',
        'strictly increasing 1-based line numbers',
        values[i],
      ));
    }
  }
  return values;
}

/** Run a validation callback and convert any `InputValidationError` into a `Result`. */
export function tryValidate<T>(validate: () => T): Result<T, InputValidationError> {
  try {
    return ok(validate());
  } catch (cause) {
    if (cause instanceof InputValidationError) return err(cause);
    throw cause;
  }
}

/** Return a short diagnostic snippet for an untrusted value inside a larger document. */
export function safeSnippet(value: unknown): string {
  return diagnosticText(describeReceived(value, 160), 160);
}
