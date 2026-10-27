import { z } from "zod";

export const LocaleSchema = z.enum(["en", "ar"]);

/** Every user-facing string in the mock data is bilingual. */
export const LocalizedSchema = z.object({ en: z.string().min(1), ar: z.string().min(1) });
export type Localized = z.infer<typeof LocalizedSchema>;

/**
 * Where a lesson's video comes from.
 * - youtube: embedded via the IFrame API (optional start/end seconds to cut a long video into lessons)
 * - upload: an instructor-uploaded file; `assetId` points at the blob in the mock IndexedDB store
 *   (later: the id of a file Express/S3 serves).
 */
export const VideoSourceSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("youtube"),
    id: z.string().length(11),
    start: z.number().int().nonnegative().optional(),
    end: z.number().int().positive().optional(),
  }),
  z.object({
    type: z.literal("upload"),
    assetId: z.string().min(1),
    mimeType: z.string().optional(),
  }),
]);
export type VideoSource = z.infer<typeof VideoSourceSchema>;

export const RoleSchema = z.enum(["student", "instructor", "admin"]);
export const LevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export type Level = z.infer<typeof LevelSchema>;
