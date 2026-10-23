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
