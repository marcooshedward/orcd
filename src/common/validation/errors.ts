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
