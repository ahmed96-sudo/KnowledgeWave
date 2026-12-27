import { mockStudentApi } from "./mock/student";
import { isHttpMode } from "./index";
import { httpStudent } from "./http/student";

export const studentApi: typeof mockStudentApi = isHttpMode ? { ...mockStudentApi, ...httpStudent } : mockStudentApi;
