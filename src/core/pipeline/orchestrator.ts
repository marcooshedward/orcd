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

