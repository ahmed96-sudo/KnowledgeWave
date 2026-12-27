import { mockInstructorApi } from "./mock/instructor";
import { isHttpMode } from "./index";
import { httpInstructor } from "./http/instructor";

export type { DashboardData } from "./mock/instructor";
export { myInstructorId, coursesOf } from "./mock/instructor";
export const instructorApi: typeof mockInstructorApi = isHttpMode ? { ...mockInstructorApi, ...httpInstructor } : mockInstructorApi;
