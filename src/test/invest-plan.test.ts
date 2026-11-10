import { describe, expect, it } from "vitest";
import { isValidPlanDraft } from "@/lib/invest-plan";

const plan = { asset: "ETH", name_fa: "اتریوم", name_en: "Ethereum", apy: "4.2", lock: "30", min: "0.1", sort: "1" };
describe("investment detail editing", () => {
  it("allows a complete editable plan", () => expect(isValidPlanDraft(plan)).toBe(true));
  it("rejects invalid APY rather than silently clearing it", () => expect(isValidPlanDraft({ ...plan, apy: "invalid" })).toBe(false));
  it("rejects a negative lock period", () => expect(isValidPlanDraft({ ...plan, lock: "-1" })).toBe(false));
  it("preserves a zero APY", () => expect(isValidPlanDraft({ ...plan, apy: "0" })).toBe(true));
});