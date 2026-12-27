import { mockStudentApi } from "./mock/student";
import { isHttpMode } from "./index";
import { withMockFallback } from "./http/fallback";
import { httpStudent } from "./http/student";

export const studentApi: typeof mockStudentApi = isHttpMode ? { ...withMockFallback("studentApi", mockStudentApi), ...httpStudent } : mockStudentApi;
