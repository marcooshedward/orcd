/**
 * @module common/logging/logger
 * @layer common
 * @responsibility Unified log formatting, severity filtering and error serialization.
 * @imports common/config, common/errors, common/text
 */

import { ERROR_CODE_CATALOG, getErrorDescriptor, type DigestErrorCode } from '../errors/codes.ts';
import { isDigestError, toDigestError, type DigestError } from '../errors/hierarchy.ts';
import type { DigestConfig, LogFormat, LogLevel } from '../config/defaults.ts';
import { diagnosticText } from '../text.ts';

/** Rank of each log level; higher means more verbose. */
const LEVEL_RANK: Readonly<Record<LogLevel, number>> = {
  silent: 0,
  error: 1,
  warn: 2,
  info: 3,
  debug: 4,
};

/** One structured log record produced by the shared logger. */
export interface LogRecord {
  readonly timestamp: string;
  readonly level: Exclude<LogLevel, 'silent'>;
  readonly message: string;
  readonly code?: DigestErrorCode;
  readonly details?: Readonly<Record<string, unknown>>;
}

/** Sink receiving formatted log lines; injectable for tests and alternative transports. */
export type LogSink = (line: string) => void;

/** Serialize a log record into the configured text or JSON representation. */
export function formatLogRecord(record: LogRecord, format: LogFormat = 'text'): string {
  const prefix = `[${record.timestamp}] ${record.level.toUpperCase()}`;
  const code = record.code !== undefined ? ` ${record.code}` : '';
  if (format === 'json') {
    return JSON.stringify({
      timestamp: record.timestamp,
      level: record.level,
      ...(record.code !== undefined ? { code: record.code } : {}),
      message: record.message,
      ...(record.details !== undefined ? { details: record.details } : {}),
    });
  }
  const details = record.details !== undefined && Object.keys(record.details).length > 0
    ? ` ${JSON.stringify(record.details)}`
    : '';
  return `${prefix}${code}: ${record.message}${details}`;
}

/** Convert any caught error into a structured log record body. */
export function describeError(cause: unknown, maxText: number): {
  readonly message: string;
  readonly code?: DigestErrorCode;
  readonly details?: Readonly<Record<string, unknown>>;
} {
  const error: DigestError = toDigestError(cause);
  return {
    message: diagnosticText(error.message, maxText),
    code: error.code,
    ...(Object.keys(error.details).length > 0 ? { details: error.details } : {}),
  };
}

/** Shared logger configured once per invocation via `DigestConfig`. */
export class DigestLogger {
  readonly level: LogLevel;
  readonly format: LogFormat;
  readonly maxDiagnosticText: number;
  private readonly sink: LogSink;

  constructor(
    options: Partial<Pick<DigestConfig, 'logLevel' | 'logFormat' | 'maxDiagnosticText'>> = {},
    sink: LogSink = (line) => console.error(line),
  ) {
    this.level = options.logLevel ?? 'info';
    this.format = options.logFormat ?? 'text';
    this.maxDiagnosticText = options.maxDiagnosticText ?? 160;
    this.sink = sink;
  }

  /** True when a message at `level` should be emitted. */
  enabled(level: Exclude<LogLevel, 'silent'>): boolean {
    return LEVEL_RANK[level] <= LEVEL_RANK[this.level] && this.level !== 'silent';
  }

  /** Emit a record with the shared format when severity allows it. */
  log(
    level: Exclude<LogLevel, 'silent'>,
    message: string,
    extras: { code?: DigestErrorCode; details?: Readonly<Record<string, unknown>>; timestamp?: string } = {},
  ): void {
    if (!this.enabled(level)) return;
    const record: LogRecord = {
      timestamp: extras.timestamp ?? new Date().toISOString(),
      level,
      message: diagnosticText(message, this.maxDiagnosticText),
      ...(extras.code !== undefined ? { code: extras.code } : {}),
      ...(extras.details !== undefined ? { details: extras.details } : {}),
    };
    this.sink(formatLogRecord(record, this.format));
  }

  error(message: string, extras?: { code?: DigestErrorCode; details?: Readonly<Record<string, unknown>> }): void {
    this.log('error', message, extras);
  }

  warn(message: string, extras?: { code?: DigestErrorCode; details?: Readonly<Record<string, unknown>> }): void {
    this.log('warn', message, extras);
  }

  info(message: string, extras?: { code?: DigestErrorCode; details?: Readonly<Record<string, unknown>> }): void {
    this.log('info', message, extras);
  }

  debug(message: string, extras?: { code?: DigestErrorCode; details?: Readonly<Record<string, unknown>> }): void {
    this.log('debug', message, extras);
  }

  /** Log a caught error using its canonical code and descriptor category. */
  logError(cause: unknown, context: string): void {
    const described = describeError(cause, this.maxDiagnosticText);
    const descriptor = described.code !== undefined ? getErrorDescriptor(described.code) : undefined;
    this.error(`${context}: ${described.message}`, {
      code: described.code ?? 'INTERNAL_ERROR',
      details: {
        ...(descriptor !== undefined ? { category: descriptor.category } : {}),
        ...described.details,
      },
    });
  }
}

/** Build a logger from a resolved configuration. */
export function createLogger(config: Pick<DigestConfig, 'logLevel' | 'logFormat' | 'maxDiagnosticText'>, sink?: LogSink): DigestLogger {
  return new DigestLogger(config, sink);
}

/** Check whether an error code is retryable according to the shared catalog. */
export function isRetryableError(cause: unknown): boolean {
  if (!isDigestError(cause)) return ERROR_CODE_CATALOG.INTERNAL_ERROR.retryable;
  return getErrorDescriptor(cause.code).retryable;
}
