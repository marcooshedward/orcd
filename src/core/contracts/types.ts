/**
 * @module core/contracts/types
 * @layer core/contracts
 * @responsibility Input/output protocols, port interfaces and state records shared by pipeline and adapters.
 * @imports common/errors, core/types (type only)
 */

import type { DigestErrorCode, ValidationErrorCode } from '../../common/errors/codes.ts';
import type { DigestError } from '../../common/errors/hierarchy.ts';
import type { Result } from '../../common/errors/result.ts';
import type { DigestDocument, ValidationReport } from '../types.ts';

/** Supported pipeline commands (mirrors the CLI command surface). */
export type PipelineCommand = 'catalog' | 'validate' | 'doc';

/** Identity of one discoverable document in an external archive. */
export interface SourceEntry {
  /** Stable logical identifier, e.g. `aaaaa-00001.md`. */
  readonly id: string;
  /** Location understood by the `DocumentSource` that produced the entry. */
  readonly path: string;
}

/**
 * Inbound port for archive discovery and content loading.
 * Implementations live in `src/adapters/`; the pipeline never imports filesystem APIs.
 */
export interface DocumentSource {
  /** Human-readable adapter identifier for diagnostics. */
  readonly kind: string;
  /** Return entries in a deterministic order; throws `DigestError` on I/O failure. */
  list(): Promise<readonly SourceEntry[]>;
  /** Return the raw document text; throws `DigestError` when unreadable or invalid. */
  read(entry: SourceEntry): Promise<string>;
}

/** A single structured output event emitted by the pipeline. */
export type OutputEvent =
  | { readonly kind: 'catalog-entry'; readonly id: string }
  | { readonly kind: 'document-json'; readonly id: string; readonly document: DigestDocument }
  | { readonly kind: 'validation-report'; readonly id: string; readonly report: ValidationReport }
  | { readonly kind: 'parse-error'; readonly id: string; readonly report: ValidationReport };

/** Outbound port for rendering pipeline results; adapters translate events to output. */
export interface ReportSink {
  emit(event: OutputEvent): void;
}

/** Name of a processing stage in the document lifecycle. */
export type StageName = 'discover' | 'load' | 'parse' | 'validate' | 'emit';

/** Outcome of one stage execution. */
export type StageStatus = 'succeeded' | 'failed' | 'skipped';

/** Immutable record of one stage transition, delivered to observers. */
export interface StageRecord {
  readonly documentId: string;
  readonly stage: StageName;
  readonly status: StageStatus;
  readonly errorCode?: DigestErrorCode;
  readonly message?: string;
}

/** Lifecycle phase of one document; `emitted` and `failed` are terminal. */
export type DocumentPhase =
  | 'discovered'
  | 'loaded'
  | 'parsed'
  | 'validated'
  | 'emitted'
  | 'failed';

/** Optional observer for state transitions and propagated failures. */
export interface PipelineObserver {
  onStage(record: StageRecord): void;
  onError(cause: DigestError, context: string): void;
}

/** Classification of a single document's processing result. */
export type DocumentStatus = 'ok' | 'invalid' | 'parse-error' | 'load-error';

/** Complete, inspectable result of processing one document. */
export interface DocumentOutcome {
  readonly id: string;
  readonly phase: DocumentPhase;
  readonly status: DocumentStatus;
  readonly stages: readonly StageRecord[];
  readonly document?: DigestDocument;
  readonly report?: ValidationReport;
  readonly error?: DigestError;
}

/** Request describing what the pipeline should run and against which archive. */
export interface PipelineRequest {
  readonly command: PipelineCommand;
  readonly archiveDir: string;
  readonly target?: string;
}

/** Injected dependencies required by `executePipeline`. */
export interface PipelineDependencies {
  readonly source: DocumentSource;
  readonly sink: ReportSink;
  readonly options?: import('./options.ts').ParseOptions;
  readonly observer?: PipelineObserver;
}

/** Aggregated outcome of one pipeline invocation. */
export interface PipelineOutcome {
  readonly command: PipelineCommand;
  readonly discovered: number;
  readonly processed: number;
  readonly failures: number;
  readonly exitCode: number;
  readonly outcomes: readonly DocumentOutcome[];
}

/** Issue code used when a document fails before semantic validation completes. */
export type PipelineFailureCode = Extract<ValidationErrorCode, 'PARSE_ERROR'>;

/** Typed result returned by the top-level pipeline orchestrator. */
export type PipelineResult = Result<PipelineOutcome, DigestError>;
