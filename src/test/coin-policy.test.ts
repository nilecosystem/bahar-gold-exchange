import { describe, it, expect } from "vitest";
import { COIN_POLICY } from "@/lib/coin-policy.server";
describe("Coin assistant store rules", () => {
  it("does not enable online payments", () => expect(COIN_POLICY.paymentOnline).toBe(false));
  it("does not promise active shipping", () => expect(COIN_POLICY.shippingActive).toBe(false));
  it("requires ID and code for ready-order pickup", () =>
    expect(COIN_POLICY.pickup).toEqual({ identityCard: true, pickupCode: true, readyOrder: true }));
  it("locks prices at order submission", () => expect(COIN_POLICY.priceLockedAtOrder).toBe(true));
  it("keeps the 2–10 day estimate non-guaranteed", () =>
    expect(COIN_POLICY.deliveryEstimateDays).toEqual({ min: 2, max: 10, guaranteed: false }));
});
