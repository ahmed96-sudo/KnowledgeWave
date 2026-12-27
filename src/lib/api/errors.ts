/** Every error code the UI branches on. The first group is shared with the mock; the rest come from the real backend. */
export type ApiErrorCode =
  | "invalidCredentials" | "emailTaken" | "notFound" | "cardInvalid" | "cardDeclined" | "banned" | "forbidden" | "conflict" | "invalid"
  | "unauthenticated" | "gone" | "validation" | "idempotencyKeyReuse" | "requestInProgress" | "tooManyRequests" | "internal";

/** Shared by the mock and http implementations. `details`, `status` and `requestId` are only set by the http client. */
export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    public info: { message?: string; details?: unknown; status?: number; requestId?: string | null } = {},
  ) {
    super(info.message ?? code);
  }
  get details() { return this.info.details; }
  get status() { return this.info.status; }
  /** `X-Request-Id` of the failed response, so support can find it in the server log. */
  get requestId() { return this.info.requestId ?? null; }
}

/** Key in the `errors` message namespace (en + ar) for a given error, so components can do `t(errorKey(err))`. */
export function errorKey(err: unknown): string {
  if (!(err instanceof ApiError)) return "generic";
  switch (err.code) {
    case "gone": return "accountGone";
    case "internal": return "generic";
    default: return err.code;
  }
}
