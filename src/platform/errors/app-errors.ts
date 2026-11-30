// The errors that domain and command code throw on purpose (CONVENTIONS.md section 7). Each has a
// stable `code` and plain-data `params`, and never a sentence: the page or the message sender turns
// the code into words in the reader's language (decision 18, CONVENTIONS.md section 14). The
// command and query helpers (platform/http) turn them into JSON with an HTTP status.
//
//   throw new NotFound('team', { id: teamId });
//   throw new Invalid('slug', 'taken');
//   throw new Conflict('match_already_completed', { matchId });
//
// This file imports nothing, so `domain/` code may throw these errors too.

/** Values a parameter may hold: what JSON keeps exactly. */
export type ErrorParam = string | number | boolean | null | readonly ErrorParam[] | { readonly [key: string]: ErrorParam };
export type ErrorParams = Readonly<Record<string, ErrorParam>>;

export const ERROR_CODES = ['unauthenticated', 'forbidden', 'not_found', 'invalid', 'conflict', 'unavailable', 'internal'] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const HTTP_STATUS: Readonly<Record<ErrorCode, number>> = {
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  invalid: 400,
  conflict: 409,
  unavailable: 503,
  internal: 500,
};

/**
 * The base of every expected error. The `message` is for logs and stack traces only (English, built
 * from the code and params); it is never sent to a client.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly params: ErrorParams;

  constructor(code: ErrorCode, params: ErrorParams = {}) {
    super(`${code} ${JSON.stringify(params)}`);
    this.name = 'AppError';
    this.code = code;
    this.params = params;
  }
}

/** No signed-in user, or a credential that does not verify. `reason` says which. */
export class Unauthenticated extends AppError {
  constructor(reason: 'missing' | 'invalid' | 'expired' = 'missing') {
    super('unauthenticated', { reason });
    this.name = 'Unauthenticated';
  }
}

/** The actor is known but may not do this action here. */
export class Forbidden extends AppError {
  constructor(action: string, params: ErrorParams = {}) {
    super('forbidden', { action, ...params });
    this.name = 'Forbidden';
  }
}

/** The thing does not exist, or not in this tournament (which reads the same to the caller). */
export class NotFound extends AppError {
  constructor(kind: string, params: ErrorParams = {}) {
    super('not_found', { kind, ...params });
    this.name = 'NotFound';
  }
}

/**
 * Input that breaks a rule. `field` is the path of the input field (`teams.0.name`), `reason` a
 * short code (`too_long`, `taken`, `deadline_passed`). Several problems at once go in `issues`.
 */
export class Invalid extends AppError {
  constructor(field: string, reason: string, params: ErrorParams = {}) {
    super('invalid', { field, reason, ...params });
    this.name = 'Invalid';
  }

  static many(issues: readonly { field: string; reason: string }[]): Invalid {
    const first = issues[0] ?? { field: '', reason: 'invalid' };
    return new Invalid(first.field, first.reason, { issues: issues.map((i) => ({ field: i.field, reason: i.reason })) });
  }
}

/** The request is valid but the current state does not allow it (`reason` says why). */
export class Conflict extends AppError {
  constructor(reason: string, params: ErrorParams = {}) {
    super('conflict', { reason, ...params });
    this.name = 'Conflict';
  }
}

/**
 * A service the request depends on does not answer (`service` names it, e.g. `sign_in_keys`). The
 * caller may try again later; nothing about the request or the credential is wrong.
 */
export class Unavailable extends AppError {
  constructor(service: string) {
    super('unavailable', { service });
    this.name = 'Unavailable';
  }
}

/** The JSON body of an error response: a code and its parameters, no text. */
export interface ErrorBody {
  error: { code: ErrorCode; params: ErrorParams };
}

/** The status and body for an expected error; anything else is `internal`, with no detail. */
export function toErrorResponse(error: unknown): { status: number; body: ErrorBody } {
  if (error instanceof AppError) {
    return { status: HTTP_STATUS[error.code], body: { error: { code: error.code, params: error.params } } };
  }
  return { status: HTTP_STATUS.internal, body: { error: { code: 'internal', params: {} } } };
}
