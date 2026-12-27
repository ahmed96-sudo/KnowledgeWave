import type { Account, AuditEntry, Category, Coupon, Course } from "@/lib/schemas";
import type { mockAdminApi as MockAdmin, OrderRow, UserRow } from "../mock/admin";
import type { CallOpts } from "../types";
import { http } from "./client";
import { toDayPoints, type WireDayPoint } from "./instructor";

type R<K extends keyof typeof MockAdmin> = Awaited<ReturnType<(typeof MockAdmin)[K]>>;
const enc = encodeURIComponent;

/** Admin area (`/admin/*`, checked against the REAL user, so it keeps working while acting as someone). */
export const httpAdmin = {
  async overview(): Promise<R<"overview">> {
    const o = await http<Omit<R<"overview">, "series"> & { series: WireDayPoint[] }>("GET", "/admin/overview");
    return { ...o, series: toDayPoints(o.series) };
  },

  listUsers: () => http<UserRow[]>("GET", "/admin/users"),
  updateUser: (id: string, patch: Pick<Account, "name" | "email" | "role">) => http("PATCH", `/admin/users/${enc(id)}`, patch),
  setBanned: (id: string, banned: boolean) => http("POST", `/admin/users/${enc(id)}/${banned ? "ban" : "unban"}`),
  /** The server emails a random one-time password to the user. */
  resetPassword: (id: string) => http("POST", `/admin/users/${enc(id)}/reset-password`),
  setDeleted: (id: string, deleted: boolean) => (deleted ? http("DELETE", `/admin/users/${enc(id)}`) : http("POST", `/admin/users/${enc(id)}/restore`)),
  userLearning: (id: string) => http<R<"userLearning">>("GET", `/admin/users/${enc(id)}/learning`),
  enrollUser: (id: string, slug: string) => http("POST", `/admin/users/${enc(id)}/enrollments`, { slug }),
  unenrollUser: (id: string, slug: string) => http("DELETE", `/admin/users/${enc(id)}/enrollments/${enc(slug)}`),
  resetProgress: (id: string, slug: string) => http("POST", `/admin/users/${enc(id)}/enrollments/${enc(slug)}/reset-progress`),

  listOrders: () => http<OrderRow[]>("GET", "/admin/orders"),
  /** With a key, a double click answers the stored 204 instead of `invalid` (already refunded). */
  refundOrder: (userId: string, orderId: string, opts?: CallOpts) => http("POST", `/admin/orders/${enc(orderId)}/refund`, { userId }, opts),

  listReviews: () => http<R<"listReviews">>("GET", "/admin/reviews"),
  setReviewHidden: (id: string, hidden: boolean) => http("POST", `/admin/reviews/${enc(id)}/${hidden ? "hide" : "restore"}`),

  listCourses: () => http<Course[]>("GET", "/admin/courses"),
  setFeatured: (slug: string, featured: boolean) => http("PATCH", `/admin/courses/${enc(slug)}/featured`, { featured }),
  restoreCourse: (slug: string) => http("POST", `/admin/courses/${enc(slug)}/restore`),

  listCategories: () => http<Category[]>("GET", "/admin/categories"),
  saveCategory: (cat: Omit<Category, "deletedAt">, isNew: boolean) =>
    isNew ? http("POST", "/admin/categories", cat) : http("PUT", `/admin/categories/${enc(cat.slug)}`, cat),
  setCategoryDeleted: (slug: string, deleted: boolean) => (deleted ? http("DELETE", `/admin/categories/${enc(slug)}`) : http("POST", `/admin/categories/${enc(slug)}/restore`)),

  listCoupons: () => http<Coupon[]>("GET", "/admin/coupons"),
  saveCoupon: (coupon: Omit<Coupon, "deletedAt">, isNew: boolean) =>
    isNew ? http("POST", "/admin/coupons", coupon) : http("PUT", `/admin/coupons/${enc(coupon.code)}`, coupon),
  setCouponDeleted: (code: string, deleted: boolean) => (deleted ? http("DELETE", `/admin/coupons/${enc(code)}`) : http("POST", `/admin/coupons/${enc(code)}/restore`)),

  audit: () => http<AuditEntry[]>("GET", "/admin/audit"),
  /** `conflict` (409) = the data changed since; the dialog offers `force`. `invalid` (422) = already reverted. */
  revert: (id: string, force = false) => http<AuditEntry>("POST", `/admin/audit/${enc(id)}/revert`, { force }),

  deleteQuestion: (threadId: string) => http("DELETE", `/admin/qa/${enc(threadId)}`),
};
