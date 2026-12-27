import { z } from "zod";
import { RoleSchema } from "./common";

export const UserSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  email: z.email(),
  role: RoleSchema,
  /** Links an instructor account to its public instructor profile. */
  instructorId: z.string().optional(),
});
export type User = z.infer<typeof UserSchema>;

export const LoginSchema = z.object({
  email: z.email({ message: "invalidEmail" }),
  password: z.string().min(6, { message: "passwordShort" }),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const RegisterSchema = z.object({
  name: z.string().min(2, { message: "nameShort" }),
  email: z.email({ message: "invalidEmail" }),
  password: z.string().min(8, { message: "passwordShort8" }),
  role: z.enum(["student", "instructor"]),
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const ForgotSchema = z.object({ email: z.email({ message: "invalidEmail" }) });
export type ForgotInput = z.infer<typeof ForgotSchema>;

export const ResetPasswordSchema = z
  .object({ next: z.string().min(8, { message: "passwordShort8" }), confirm: z.string() })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "passwordMismatch" });
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

export const ContactSchema = z.object({
  name: z.string().min(2, { message: "nameShort" }),
  email: z.email({ message: "invalidEmail" }),
  message: z.string().min(10, { message: "messageShort" }),
});
export type ContactInput = z.infer<typeof ContactSchema>;

/** Mock account registry entry (the password is stored in clear text because it is a demo). */
export const AccountSchema = UserSchema.extend({
  password: z.string(),
  createdAt: z.string(),
  bannedAt: z.string().optional(),
  deletedAt: z.string().optional(),
});
export type Account = z.infer<typeof AccountSchema>;
