import { describe, expect, it } from "vitest";
import { savedWebhookIds } from "./paypal.server";
import { PAYPAL_WEBHOOK_EVENTS, PAYPAL_WEBHOOK_ORIGINS } from "@/lib/payment-origin";

describe("PayPal webhook settings", () => {
  it("uses the primary ID plus other registered addresses for the same mode only, without duplicates", () => {
    const cfg = { webhook_id_sandbox: "1AB23456CD789012E", webhook_ids_sandbox: ["1AB23456CD789012E", "9ZZ00000YY111111X"], webhook_id_live: "LIVE0000000000001" };
    expect(savedWebhookIds("sandbox", cfg)).toEqual(["1AB23456CD789012E", "9ZZ00000YY111111X"]);
    expect(savedWebhookIds("live", cfg)).toEqual(["LIVE0000000000001"]);
  });
  it("ignores malformed IDs", () => {
    expect(savedWebhookIds("sandbox", { webhook_id_sandbox: "x; drop", webhook_ids_sandbox: [42, null] })).toEqual([]);
  });
  it("only registers HTTPS site addresses and listens for capture refunds and reversals", () => {
    expect(PAYPAL_WEBHOOK_ORIGINS.every((o) => o.startsWith("https://"))).toBe(true);
    expect(PAYPAL_WEBHOOK_EVENTS).toContain("PAYMENT.CAPTURE.REFUNDED");
    expect(PAYPAL_WEBHOOK_EVENTS).toContain("PAYMENT.CAPTURE.REVERSED");
  });
});
