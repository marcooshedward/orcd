/**
 * @module core/pipeline/orchestrator
 * @layer core/pipeline
 * @responsibility Orchestrate discover -> load -> parse -> validate -> emit against injected ports.
 * @imports common/errors, core/contracts, core/pipeline/state, core/parser, core/validator
 */

import { exitCodeForError } from '../../common/errors/codes.ts';
import { DigestAdapterError, toDigestError, type DigestError } from '../../common/errors/hierarchy.ts';
import { err, ok, type Result } from '../../common/errors/result.ts';
import { checkParseOptions } from '../contracts/options.ts';
import type {
  DocumentOutcome,
  OutputEvent,
  PipelineDependencies,
  PipelineOutcome,
  PipelineRequest,
  PipelineResult,
  SourceEntry,
  StageRecord,
} from '../contracts/types.ts';
import { parseDigestDocument } from '../parser.ts';
import type { ValidationReport } from '../types.ts';
import { validateDigestDocument } from '../validator.ts';
import { advance, complete, fail, initialOutcome } from './state.ts';

function emptyReport(message: string): ValidationReport {
  return {
    valid: false,
    issues: [{ code: 'PARSE_ERROR', message }],
    stats: { itemCount: 0, blobCount: 0, commitCount: 0, uniqueSourceCount: 0 },
  };
}

function observeStage(deps: PipelineDependencies, record: StageRecord): void {
  deps.observer?.onStage(record);
}

function observeError(deps: PipelineDependencies, cause: DigestError, context: string): void {
  deps.observer?.onError(cause, context);
}

/** Mark `load` as failed and attach the normalized error to the outcome. */
function loadFailure(outcome: DocumentOutcome, error: DigestError): DocumentOutcome {
  const transition = fail(outcome, 'load', 'load-error', error.code, error.message);
  return { ...transition.outcome, error };
}

/** Mark `parse` as failed and emit a structured parse-error report for presentation. */
function parseFailure(outcome: DocumentOutcome, error: DigestError, deps: PipelineDependencies): DocumentOutcome {
  const transition = fail(outcome, 'parse', 'parse-error', error.code, error.message);
  const failed: DocumentOutcome = { ...transition.outcome, error };
  deps.sink.emit({ kind: 'parse-error', id: outcome.id, report: emptyReport(error.message) });
  observeStage(deps, transition.record);
  return failed;
}

/** Process one entry through load -> parse -> validate/emit, recording every transition. */
export async function processDocument(
  entry: SourceEntry,
  deps: PipelineDependencies,
  command: PipelineRequest['command'],
): Promise<DocumentOutcome> {
  let outcome = initialOutcome(entry.id);
  let raw: string;
  try {
    raw = await deps.source.read(entry);
  } catch (cause) {
    const error = toDigestError(cause, `Cannot load document: ${entry.id}`);
    const transition = fail(outcome, 'load', 'load-error', error.code, error.message);
    observeStage(deps, transition.record);
    observeError(deps, error, `load:${entry.id}`);
    return { ...transition.outcome, error };
  }
  const loaded = advance(outcome, 'load', 'loaded');
  outcome = loaded.outcome;
  observeStage(deps, loaded.record);

  const options = checkParseOptions(deps.options ?? {});
  if (!options.ok) {
    observeError(deps, options.error, `options:${entry.id}`);
    return parseFailure(outcome, options.error, deps);
  }

  let doc;
  try {
    doc = parseDigestDocument(raw, entry.id, options.value);
  } catch (cause) {
    const error = toDigestError(cause, `Cannot parse document: ${entry.id}`);
    observeError(deps, error, `parse:${entry.id}`);
    return parseFailure(outcome, error, deps);
  }
  const parsed = advance(outcome, 'parse', 'parsed');
  outcome = { ...parsed.outcome, document: doc };
  observeStage(deps, parsed.record);

  if (command === 'doc') {
    deps.sink.emit({ kind: 'document-json', id: entry.id, document: doc });
    const emitted = complete(outcome);
    observeStage(deps, emitted.stages[emitted.stages.length - 1]);
    return emitted;
  }

  const report = validateDigestDocument(doc);
  const validated = advance(outcome, 'validate', 'validated');
  outcome = { ...validated.outcome, report };
  observeStage(deps, validated.record);

  deps.sink.emit({ kind: 'validation-report', id: entry.id, report });
  const emitted = complete(outcome, report.valid ? 'ok' : 'invalid');
  observeStage(deps, emitted.stages[emitted.stages.length - 1]);
  return emitted;
}
