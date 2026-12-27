import { create } from "zustand";
import { persist } from "zustand/middleware";

/** A coupon the server accepted. Display only: the server recomputes the price at checkout. */
export type AppliedCoupon = { code: string; percent: number };

type CartState = {
  slugs: string[];
  coupon: AppliedCoupon | null;
  setCoupon: (coupon: AppliedCoupon | null) => void;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      slugs: [],
      coupon: null,
      setCoupon: (coupon) => set({ coupon }),
      add: (slug) => set((s) => (s.slugs.includes(slug) ? s : { slugs: [...s.slugs, slug] })),
      remove: (slug) => set((s) => ({ slugs: s.slugs.filter((x) => x !== slug) })),
      clear: () => set({ slugs: [], coupon: null }),
    }),
    {
      name: "kw-cart",
      skipHydration: true,
      version: 1,
      // v0 stored the coupon as a bare code string (validated locally); without a percent it must be re-validated, so drop it.
      migrate: (state) => {
        const s = state as { slugs?: string[]; coupon?: unknown };
        return { slugs: s.slugs ?? [], coupon: typeof s.coupon === "object" && s.coupon ? (s.coupon as AppliedCoupon) : null } as CartState;
      },
    },
  ),
);
