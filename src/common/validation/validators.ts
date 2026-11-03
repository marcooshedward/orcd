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
