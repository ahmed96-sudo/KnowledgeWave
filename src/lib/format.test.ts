import { describe, expect, it } from "vitest";
import { formatCurrency, formatMoney, formatPrice, pick } from "./format";

describe("format", () => {
  it("formats USD and treats 0 as free for course prices", () => {
    expect(formatPrice(49.99, "en")).toBe("$49.99");
    expect(formatPrice(0, "en")).toBeNull();
    expect(formatMoney(19, "en")).toBe("$19");
    expect(formatMoney(0, "en")).toBe("$0");
    expect(formatCurrency(3, "en")).toBe("$3.00");
    expect(formatCurrency(26.99, "en")).toBe("$26.99");
  });
  it("picks the right language", () => {
    expect(pick({ en: "Hi", ar: "مرحبا" }, "ar")).toBe("مرحبا");
    expect(pick({ en: "Hi", ar: "مرحبا" }, "en")).toBe("Hi");
  });
});
