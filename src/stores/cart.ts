import { create } from "zustand";
import { persist } from "zustand/middleware";

type CartState = {
  slugs: string[];
  coupon: string | null;
  setCoupon: (code: string | null) => void;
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
    { name: "kw-cart", skipHydration: true },
  ),
);
