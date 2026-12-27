import { mockAdminApi } from "./mock/admin";
import { isHttpMode } from "./index";
import { withMockFallback } from "./http/fallback";

export type { UserRow, OrderRow } from "./mock/admin";
export const adminApi: typeof mockAdminApi = isHttpMode ? withMockFallback("adminApi", mockAdminApi) : mockAdminApi;
