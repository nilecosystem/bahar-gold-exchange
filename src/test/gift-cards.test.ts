import { describe, it, expect } from "vitest";
import { isRegionCode, tomanToRial, USD_CONVERSION_FEE_TOMAN } from "@/lib/gift-cards";
import { usdBreakdown } from "@/lib/digital-terms";
import { isRedeemGuide, redeemGuidePages } from "@/lib/ecosystem";

describe("gift card regions and pricing", () => {
  it("accepts ISO-style and GLOBAL region codes", () => {
    expect(isRegionCode("US")).toBe(true);
    expect(isRegionCode("GLOBAL")).toBe(true);
  });
  it("rejects lowercase or too-long codes", () => {
    expect(isRegionCode("us")).toBe(false);
    expect(isRegionCode("WORLDWIDE")).toBe(false);
  });
  it("shows rial as toman × 10 (same price in every region)", () => expect(tomanToRial(2_874_000)).toBe(28_740_000));
  it("uses a 20,000 toman per-dollar fee, matching the checkout breakdown", () => {
    expect(USD_CONVERSION_FEE_TOMAN).toBe(20000);
    expect(usdBreakdown(10, 267_400)).toEqual({ base: 2_674_000, fee: 200_000, tax: 0, total: 2_874_000 });
  });
  it("has a redeem guide for each major gift card brand", () => {
    for (const k of ["redeem-apple", "redeem-google-play", "redeem-playstation", "redeem-xbox", "redeem-steam"]) expect(isRedeemGuide(k)).toBe(true);
    expect(redeemGuidePages).toHaveLength(11);
    expect(isRedeemGuide("about")).toBe(false);
  });
});
