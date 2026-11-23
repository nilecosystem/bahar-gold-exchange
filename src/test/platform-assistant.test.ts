import { describe, it, expect } from "vitest";
import { PLATFORM_POLICY, platformInstructions } from "@/lib/platform-assistant.server";

describe("Platform & support assistant rules", () => {
  it("sells digital products only", () => {
    expect(PLATFORM_POLICY.digitalOnly).toBe(true);
    expect(PLATFORM_POLICY.physicalProductsSold).toBe(false);
  });
  it("keeps one price for every gift card region", () => expect(PLATFORM_POLICY.samePriceAllRegions).toBe(true));
  it("states the 20,000 toman per-dollar conversion fee", () => expect(PLATFORM_POLICY.usdConversionFeeToman).toBe(20000));
  it("locks prices at order submission", () => expect(PLATFORM_POLICY.priceLockedAtOrder).toBe(true));
  it("never guarantees investment returns", () => expect(PLATFORM_POLICY.investmentReturnsGuaranteed).toBe(false));
  it("answers in the customer's language", () => {
    const facts = { catalog: [], regions: [], tokens: [], publicSales: [] };
    expect(platformInstructions(facts, "fa")).toContain("Reply in Persian");
    expect(platformInstructions(facts, "en")).toContain("Reply in English");
  });
});
