import { create } from "zustand";
import { persist } from "zustand/middleware";

type CartState = {
  slugs: string[];
  add: (slug: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      slugs: [],
      add: (slug) => set((s) => (s.slugs.includes(slug) ? s : { slugs: [...s.slugs, slug] })),
      remove: (slug) => set((s) => ({ slugs: s.slugs.filter((x) => x !== slug) })),
      clear: () => set({ slugs: [] }),
    }),
    { name: "kw-cart", skipHydration: true },
  ),
);
