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
