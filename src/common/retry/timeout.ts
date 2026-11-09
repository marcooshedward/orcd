/**
 * @module common/retry/timeout
 * @layer common
 * @responsibility Deadline enforcement with deterministic cleanup and precise timeout/abort errors.
 * @imports common/errors, common/retry/policy
 */

import { DigestError, toDigestError } from '../errors/hierarchy.ts';
import { abortError } from './policy.ts';

/** Options controlling a single timed operation. */
export interface TimeoutOptions {
  /** External signal that cancels the operation in addition to the deadline. */
  readonly signal?: AbortSignal;
  /** Injectable clock for deterministic diagnostics. */
  readonly now?: () => number;
  /** Operation label echoed in timeout diagnostics. */
  readonly label?: string;
}
