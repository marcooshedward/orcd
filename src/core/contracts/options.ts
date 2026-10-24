/**
 * @module core/contracts/options
 * @layer core/contracts
 * @responsibility Public parsing and validation option contract with shared defaults.
 * @imports common/config, common/errors
 */

import { DEFAULT_CONFIG, type DigestConfig } from '../../common/config/defaults.ts';
import { DigestConfigError } from '../../common/errors/hierarchy.ts';
import { err, ok, type Result } from '../../common/errors/result.ts';

/** Parse options that can be tightened by callers without changing defaults. */
