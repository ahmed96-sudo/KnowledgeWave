import { mockAdminApi } from "./mock/admin";
import { isHttpMode } from "./index";
import { httpAdmin } from "./http/admin";

export type { UserRow, OrderRow } from "./mock/admin";
export const adminApi: typeof mockAdminApi = isHttpMode ? { ...mockAdminApi, ...httpAdmin } : mockAdminApi;
