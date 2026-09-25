/**
 * @module common/url
 * @layer common
 * @responsibility Safe URL inspection and citation host validation.
 * @imports common/constants
 */

import { ALLOWED_SOURCE_HOSTS, GITHUB_RESOURCE_KINDS } from './constants.ts';

/** Structural classification of a citation link. */
export type SourceUrlKind = 'blob' | 'commit' | 'other';

/** Normalized facts extracted from a valid citation URL. */
export interface SourceUrlInfo {
  readonly href: string;
  readonly host: string;
  readonly pathname: string;
  readonly kind: SourceUrlKind;
}

/**
 * Parse a citation URL with strict protocol/host rules.
 * Returns null instead of throwing so callers decide how to report the failure.
 */
export function inspectSourceUrl(raw: string): SourceUrlInfo | null {
  const candidate = raw.trim();
  if (candidate === '' || /\s/.test(candidate)) return null;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_SOURCE_HOSTS.has(host)) return null;

  const pathname = parsed.pathname;
  const segments = pathname.split('/').filter((segment) => segment.length > 0);
  // Expected shape: <owner>/<repo>/<blob|commit>/<ref>/<resource...>
  const resource = segments[2] ?? '';
  const kind: SourceUrlKind = GITHUB_RESOURCE_KINDS.has(resource)
    ? (resource as SourceUrlKind)
    : 'other';

  return { href: parsed.href, host, pathname, kind };
}

/** Convenience predicate for allowed HTTPS citation URLs. */
export function isAllowedSourceUrl(raw: string): boolean {
  return inspectSourceUrl(raw) !== null;
}
