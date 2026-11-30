// What commands and query routes share: reading the input, turning zod's findings into `Invalid`,
// and the JSON answers. An answer that depends on who asks is never stored by a cache (no-store).

import type { z } from 'zod';
import { Invalid, toErrorResponse } from '@/platform/errors/app-errors';
import { reportError } from '@/platform/errors/error-reporting';
import { log } from '@/platform/log';

/** Bodies above this are refused before parsing; no command needs more. */
export const MAX_BODY_BYTES = 1_000_000;

const PRIVATE = { 'Cache-Control': 'no-store' } as const;

/** The JSON body of a request; an empty body is `{}`. */
export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) throw new Invalid('body', 'too_large', { maxBytes: MAX_BODY_BYTES });
  if (text.trim() === '') return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Invalid('body', 'not_json');
  }
}

/** A request's query string as an object; a repeated key keeps its last value. */
export function searchParamsInput(request: Request): Record<string, string> {
  return Object.fromEntries(new URL(request.url).searchParams);
}

/**
 * Parses input with a schema. Each problem becomes `{ field, reason }`: the field's path and zod's
 * issue code, or the `reason` a refinement gives in its params (`refine(f, { params: { reason } })`).
 * zod's English messages are dropped.
 */
export function parseInput<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data as z.infer<S>;
  throw Invalid.many(parsed.error.issues.map((issue) => {
    const params = (issue as { params?: { reason?: unknown } }).params;
    const reason = typeof params?.reason === 'string' ? params.reason : issue.code;
    return { field: issue.path.join('.'), reason };
  }));
}

/** A successful private answer. */
export function privateJson(body: unknown): Response {
  return Response.json(body, { headers: PRIVATE });
}

/**
 * The answer for an error: an expected error as its code and parameters; anything else as
 * `internal`, reported with the context, never with its message in the body.
 */
export function errorJson(error: unknown, context: Record<string, unknown>): Response {
  const { status, body } = toErrorResponse(error);
  // reportError sends it to Sentry, or writes it as an `error.reported` log line without one.
  if (status === 500) reportError(error, context);
  else log.info('http.refused', { ...context, code: body.error.code });
  return Response.json(body, { status, headers: PRIVATE });
}
