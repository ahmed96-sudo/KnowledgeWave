import { mockInstructorApi } from "./mock/instructor";
import { isHttpMode } from "./index";
import { withMockFallback } from "./http/fallback";

export type { DashboardData } from "./mock/instructor";
export { myInstructorId, coursesOf } from "./mock/instructor";
export const instructorApi: typeof mockInstructorApi = isHttpMode ? withMockFallback("instructorApi", mockInstructorApi) : mockInstructorApi;
