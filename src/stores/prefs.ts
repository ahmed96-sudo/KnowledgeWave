import { create } from "zustand";
import { persist } from "zustand/middleware";

type PrefsState = {
  recentSearches: string[];
  viewedCategories: string[];
  addSearch: (q: string) => void;
  clearSearches: () => void;
  viewCategory: (slug: string) => void;
};

const MAX_SEARCHES = 5;
const MAX_VIEWED = 20;

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      recentSearches: [],
      viewedCategories: [],
      addSearch: (q) => {
        const term = q.trim();
        if (!term) return;
        set((s) => ({ recentSearches: [term, ...s.recentSearches.filter((x) => x !== term)].slice(0, MAX_SEARCHES) }));
      },
      clearSearches: () => set({ recentSearches: [] }),
      viewCategory: (slug) => set((s) => ({ viewedCategories: [...s.viewedCategories, slug].slice(-MAX_VIEWED) })),
    }),
    { name: "kw-prefs", skipHydration: true },
  ),
);
