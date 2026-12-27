import { mockApi } from "./mock";
import { httpApi } from "./http";
import { withMockFallback } from "./http/fallback";

export { ApiError } from "./errors";
export { toUser, listAccounts } from "./mock";

/** `NEXT_PUBLIC_API_MODE=http` talks to the backend; anything else (default) is the in-browser mock. */
export const isHttpMode = process.env.NEXT_PUBLIC_API_MODE === "http";

export const api: typeof mockApi = isHttpMode ? { ...withMockFallback("api", mockApi), ...httpApi } : mockApi;
