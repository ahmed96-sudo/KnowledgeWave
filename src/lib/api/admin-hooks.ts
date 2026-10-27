"use client";

import { useQuery } from "@tanstack/react-query";
import { adminApi } from "./admin";
import { useSession } from "@/stores/session";

const useAdminKey = () => useSession((s) => (s.realUser ?? s.user)?.id);

/** Admin reads. Writes go through useCatalogAction (it refreshes every cached query afterwards). */
export const useAdminOverview = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "overview", id], queryFn: adminApi.overview, enabled: !!id }); };
export const useAdminUsers = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "users", id], queryFn: adminApi.listUsers, enabled: !!id }); };
export const useAdminCourses = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "courses", id], queryFn: adminApi.listCourses, enabled: !!id }); };
export const useAdminOrders = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "orders", id], queryFn: adminApi.listOrders, enabled: !!id }); };
export const useAdminReviews = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "reviews", id], queryFn: adminApi.listReviews, enabled: !!id }); };
export const useAdminCategories = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "categories", id], queryFn: adminApi.listCategories, enabled: !!id }); };
export const useAdminCoupons = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "coupons", id], queryFn: adminApi.listCoupons, enabled: !!id }); };
export const useAdminAudit = () => { const id = useAdminKey(); return useQuery({ queryKey: ["admin", "audit", id], queryFn: adminApi.audit, enabled: !!id }); };
export const useUserLearning = (userId: string | undefined) => useQuery({ queryKey: ["admin", "learning", userId], queryFn: () => adminApi.userLearning(userId!), enabled: !!userId });
