/**
 * @module core/validator
 * @layer core
 * @responsibility Semantic checks and diagnostics over a parsed DigestDocument.
 * @imports common/*
 */

import { UPDATED_AT_PATTERN } from '../common/constants.ts';
import { diagnosticText } from '../common/text.ts';
import { inspectSourceUrl } from '../common/url.ts';
import type { DigestDocument, ValidationIssue, ValidationReport } from './types.ts';

/** Validate a parsed document without throwing; collect every issue found. */
