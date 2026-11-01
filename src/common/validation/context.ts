/**
 * @module common/validation/context
 * @layer common
 * @responsibility Composable validation context for nested fields and source locations.
 * @imports common/validation/errors
 */

import { InputValidationError, type ValidationErrorContext } from './errors.ts';

/** Immutable location state carried while validating nested structures. */
