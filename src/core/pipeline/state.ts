/**
 * @module core/pipeline/state
 * @layer core/pipeline
 * @responsibility Pure, immutable state transitions for the per-document processing lifecycle.
 * @imports core/contracts
 */

import type {
  DocumentOutcome,
  DocumentPhase,
  DocumentStatus,
  StageName,
  StageRecord,
} from '../contracts/types.ts';

/** End of stage transition carrying the updated outcome. */
