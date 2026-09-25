/**
 * @module common/constants
 * @layer common
 * @responsibility Shared literals, field labels and safety limits for digest documents.
 * @imports None. This is a leaf module.
 */

/** Canonical column name used by every archived digest issue. */
export const DIGEST_COLUMN = 'AI Builders Digest';

/** Exact line prefixes that define structured metadata and citations. */
export const FIELD_PREFIXES = {
  updatedAt: '更新时间：',
  column: '栏目：',
  topic: '主题：',
  source: '｜来源：',
} as const;

/** Fixed structural headings inside a digest issue. */
export const SECTION_HEADINGS = {
  summary: '摘要',
  body: '正文',
  digest: 'AI Builders Digest 今日热点快报',
} as const;

/** Filename convention for the historical flat archive kept at repository root. */
export const LEGACY_FILE_PATTERN = /^[a-z]{5}-\d{5}\.md$/;

/** Maximum accepted raw document size in bytes (UTF-8), to guard against runaway inputs. */
export const MAX_DOCUMENT_BYTES = 512 * 1024;

/** Maximum number of citation lines accepted in a single document. */
export const MAX_SOURCE_LINES = 1000;

/** Maximum number of characters echoed back in diagnostics. */
export const MAX_DIAGNOSTIC_TEXT = 160;

/** Hosts permitted in citation URLs; all legacy issues point to GitHub. */
export const ALLOWED_SOURCE_HOSTS: ReadonlySet<string> = new Set(['github.com']);

/** GitHub URL path segments that identify a citation's resource kind. */
export const GITHUB_RESOURCE_KINDS: ReadonlySet<string> = new Set(['blob', 'commit']);

/** Supported date-time shape for the `更新时间` field. */
export const UPDATED_AT_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
