/**
 * Dumps the frontend's seed data to docs/seed/*.json so the backend can load the same catalog.
 *   npx tsx scripts/export-seed.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { categories, courses, instructors, reviews, roadmaps, testimonials } from "../src/lib/mock-data";
import { quizBank } from "../src/lib/mock-data/quizzes";
import { demoUsers } from "../src/lib/mock-data/users";
import { seedQa } from "../src/lib/mock-data/qa";

const out = "docs/seed";
mkdirSync(out, { recursive: true });
const files = { categories, courses, instructors, reviews, roadmaps, testimonials, quizzes: quizBank, "demo-users": demoUsers, qa: seedQa() };
for (const [name, data] of Object.entries(files)) {
  writeFileSync(`${out}/${name}.json`, JSON.stringify(data, null, 2) + "\n");
  console.log(name, Array.isArray(data) ? data.length : Object.keys(data).length);
}
