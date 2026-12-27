import { ApiError, type ApiErrorCode } from "../errors";

const CODES: readonly ApiErrorCode[] = [
  "invalidCredentials", "emailTaken", "notFound", "cardInvalid", "cardDeclined", "banned", "forbidden", "conflict", "invalid",
  "unauthenticated", "gone", "validation", "idempotencyKeyReuse", "requestInProgress", "tooManyRequests", "internal",
];

export type HttpOptions = { idempotencyKey?: string; signal?: AbortSignal };

/** Called when ANY call (outside /auth/*) is rejected because the session is no longer valid. Set once by the app shell. */
type AuthLost = (code: "banned" | "gone" | "unauthenticated") => void;
let authLost: AuthLost | null = null;
export const onAuthLost = (fn: AuthLost | null) => { authLost = fn; };

/** Called with `true` while a request waits on a `409 requestInProgress` (the server is still running the same key) and `false` when it ends. */
type Notice = (active: boolean) => void;
let stillProcessing: Notice | null = null;
export const onStillProcessing = (fn: Notice | null) => { stillProcessing = fn; };

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * The only place that talks to the backend. Base path is `/api` (Next rewrites it to the API origin, so cookies stay first-party).
 * Errors become `ApiError` with the server's `code`, `details` and the `X-Request-Id`.
 * With an `idempotencyKey` a failed call is retried with the SAME key (network error / 5xx up to 2 times; `requestInProgress`
 * every second up to 10 times), so a retry can never run the action twice. Without a key nothing is retried.
 */
export async function http<T = void>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown, opts: HttpOptions = {}): Promise<T> {
  let waiting = false;
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await send<T>(method, path, body, opts);
      } catch (err) {
        if (!opts.idempotencyKey || !(err instanceof ApiError)) throw err;
        const inProgress = err.code === "requestInProgress";
        if (!(inProgress ? attempt < 10 : err.code === "internal" && attempt < 2)) throw err;
        if (inProgress && !waiting) { waiting = true; stillProcessing?.(true); } // tell the user instead of showing an error
        await sleep(inProgress ? 1000 : 500 * 2 ** attempt);
      }
    }
  } finally {
    if (waiting) stillProcessing?.(false);
  }
}

async function send<T>(method: string, path: string, body: unknown, opts: HttpOptions): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET") headers["X-Requested-With"] = "fetch"; // CSRF defence: the API answers 403 without it
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, credentials: "include", headers, body: body === undefined ? undefined : JSON.stringify(body), signal: opts.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("internal", { message: "Network error" });
  }
  const requestId = res.headers.get("X-Request-Id");

  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; details?: unknown } } | null;
    const raw = json?.error?.code as ApiErrorCode | undefined;
    const code: ApiErrorCode = raw && CODES.includes(raw) ? raw : res.status >= 500 ? "internal" : "invalid";
    const err = new ApiError(code, { message: json?.error?.message, details: json?.error?.details, status: res.status, requestId });
    if (code === "idempotencyKeyReuse") console.error("[api] idempotency key reused for a different request: a key must be reset when the inputs change", path);
    if ((code === "banned" || code === "gone" || code === "unauthenticated") && !path.startsWith("/auth/")) authLost?.(code);
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
