import { mockStudentApi } from "./mock/student";
import { isHttpMode } from "./index";
import { withMockFallback } from "./http/fallback";

export const studentApi: typeof mockStudentApi = isHttpMode ? withMockFallback("studentApi", mockStudentApi) : mockStudentApi;
