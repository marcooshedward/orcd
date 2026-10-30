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

/** Record a failed stage and move the document into a terminal `failed` phase. */
export function fail(
  outcome: DocumentOutcome,
  stage: StageName,
  status: Exclude<DocumentStatus, 'ok'>,
  errorCode: StageRecord['errorCode'],
  message: string,
): Transition {
  const record: StageRecord = {
    documentId: outcome.id,
    stage,
    status: 'failed',
    ...(errorCode !== undefined ? { errorCode } : {}),
    message,
  };
  return {
    outcome: {
      ...outcome,
      phase: 'failed',
      status,
      stages: [...outcome.stages, record],
    },
    record,
  };
}

/** Terminal success transition (phase `emitted`, status preserved). */
export function complete(outcome: DocumentOutcome, status: DocumentStatus = 'ok'): DocumentOutcome {
  const next = advance(outcome, 'emit', 'emitted');
  return { ...next.outcome, status };
}
