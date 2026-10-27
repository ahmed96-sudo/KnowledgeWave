import type { User } from "@/lib/schemas";

/** Demo accounts shown on the login page. Passwords are mock-only. */
export const DEMO_PASSWORD = "demo1234";

export const demoUsers: User[] = [
  { id: "u-student", name: "Amira Student", email: "student@knowledgewave.dev", role: "student" },
  { id: "u-instructor", name: "Omar Haddad", email: "instructor@knowledgewave.dev", role: "instructor", instructorId: "omar-haddad" },
  { id: "u-admin", name: "Admin", email: "admin@knowledgewave.dev", role: "admin" },
];
