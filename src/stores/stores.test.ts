import { beforeEach, describe, expect, it } from "vitest";
import { useCart } from "./cart";
import { usePrefs } from "./prefs";
import { useSession } from "./session";

beforeEach(() => {
  useCart.setState({ slugs: [] });
  usePrefs.setState({ recentSearches: [], viewedCategories: [] });
  useSession.setState({ user: null });
});

describe("cart", () => {
  it("adds without duplicates and removes", () => {
    useCart.getState().add("a");
    useCart.getState().add("a");
    useCart.getState().add("b");
    expect(useCart.getState().slugs).toEqual(["a", "b"]);
    useCart.getState().remove("a");
    expect(useCart.getState().slugs).toEqual(["b"]);
    useCart.getState().clear();
    expect(useCart.getState().slugs).toEqual([]);
  });
});

describe("prefs", () => {
  it("keeps the 5 most recent unique searches, newest first", () => {
    ["a", "b", "c", "d", "e", "f", "c"].forEach((q) => usePrefs.getState().addSearch(q));
    expect(usePrefs.getState().recentSearches).toEqual(["c", "f", "e", "d", "b"]);
  });
  it("ignores blank searches", () => {
    usePrefs.getState().addSearch("   ");
    expect(usePrefs.getState().recentSearches).toEqual([]);
  });
  it("caps viewed categories", () => {
    for (let i = 0; i < 30; i++) usePrefs.getState().viewCategory(`c${i}`);
    expect(usePrefs.getState().viewedCategories).toHaveLength(20);
  });
});

describe("session", () => {
  it("sets and clears the role cookie the proxy reads", () => {
    useSession.getState().signIn({ id: "1", name: "A", email: "a@b.co", role: "admin" });
    expect(document.cookie).toContain("kw_session=admin");
    expect(useSession.getState().user?.role).toBe("admin");
    useSession.getState().signOut();
    expect(document.cookie).not.toContain("kw_session=admin");
    expect(useSession.getState().user).toBeNull();
  });
});

describe("cart coupon", () => {
  it("holds the validated code and percent, and clear() drops it", () => {
    useCart.getState().setCoupon({ code: "WAVE10", percent: 10 });
    expect(useCart.getState().coupon).toEqual({ code: "WAVE10", percent: 10 });
    useCart.getState().clear();
    expect(useCart.getState().coupon).toBeNull();
  });
  it("migrates a v0 cart (coupon was a bare string) by dropping the coupon", async () => {
    localStorage.setItem("kw-cart", JSON.stringify({ state: { slugs: ["a"], coupon: "WAVE10" }, version: 0 }));
    await useCart.persist.rehydrate();
    expect(useCart.getState().slugs).toEqual(["a"]);
    expect(useCart.getState().coupon).toBeNull();
    localStorage.removeItem("kw-cart");
  });
});
