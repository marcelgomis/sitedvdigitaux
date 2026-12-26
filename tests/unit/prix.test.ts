import { describe, expect, it } from "vitest";
import { discountPercent, formatFcfa } from "@/lib/prix";

const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatFcfa", () => {
  it("sépare les milliers", () => {
    expect(plain(formatFcfa(0))).toBe("0 FCFA");
    expect(plain(formatFcfa(1000))).toBe("1 000 FCFA");
    expect(plain(formatFcfa(1250000))).toBe("1 250 000 FCFA");
  });

  it("n'utilise que des espaces insécables", () => {
    expect(formatFcfa(1000)).not.toContain(" ");
  });

  it.each([-1, 10.5, NaN, Infinity])("refuse %s", (amount) => {
    expect(() => formatFcfa(amount)).toThrow(RangeError);
  });
});

describe("discountPercent", () => {
  it("calcule la remise", () => {
    expect(discountPercent(1000, 5000)).toBe(80);
  });

  it("n'exagère jamais la remise", () => {
    expect(discountPercent(1001, 3000)).toBe(66);
    expect(discountPercent(1, 100000)).toBe(99);
  });

  it("renvoie null sans vraie remise", () => {
    expect(discountPercent(1000, null)).toBeNull();
    expect(discountPercent(1000, 1000)).toBeNull();
    expect(discountPercent(1000, 500)).toBeNull();
    expect(discountPercent(9999, 10000)).toBeNull();
  });
});
