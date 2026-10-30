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
export interface Transition {
  readonly outcome: DocumentOutcome;
  readonly record: StageRecord;
}

/** Create the initial outcome for a discovered entry. */
export function initialOutcome(id: string): DocumentOutcome {
  return {
    id,
    phase: 'discovered',
    status: 'ok',
    stages: [{ documentId: id, stage: 'discover', status: 'succeeded' }],
  };
}

/** Append one stage record and advance the document phase. */
export function advance(
  outcome: DocumentOutcome,
  stage: StageName,
  phase: DocumentPhase,
): Transition {
  const record: StageRecord = { documentId: outcome.id, stage, status: 'succeeded' };
  return {
    outcome: {
      ...outcome,
      phase,
      stages: [...outcome.stages, record],
    },
    record,
  };
}
