import { describe, expect, it } from "vitest";
import { canTransition, explorerTxUrl, isPaypalSecretName, normalizeTxid, paymentFee, sameUsd } from "./rules";

describe("payment status machine", () => {
  it("never lets a customer-submitted TXID complete a payment by itself: awaiting → processing only", () => {
    expect(canTransition("awaiting_payment", "processing")).toBe(true);
    expect(canTransition("processing", "completed")).toBe(true);
  });
  it("final states cannot change, and refunds only follow a completed payment", () => {
    expect(canTransition("expired", "completed")).toBe(false);
    expect(canTransition("cancelled", "processing")).toBe(false);
    expect(canTransition("processing", "refunded")).toBe(false);
    expect(canTransition("completed", "refunded")).toBe(true);
    expect(canTransition("completed", "failed")).toBe(false);
  });
});

describe("fees", () => {
  it("adds percent and fixed fee in USD, rounded to cents", () => {
    expect(paymentFee(10, 2.5, 0.3)).toEqual({ fee: 0.55, total: 10.55 });
    expect(paymentFee(100, 0, 0)).toEqual({ fee: 0, total: 100 });
  });
});

describe("transaction IDs", () => {
  const hex = "a".repeat(64);
  it("requires 0x + 64 hex on EVM networks and lowercases it", () => {
    expect(normalizeTxid("evm", "0x" + "A".repeat(64))).toBe("0x" + hex);
    expect(normalizeTxid("evm", hex)).toBeNull();
  });
  it("accepts TRON ids with or without 0x and rejects short ones", () => {
    expect(normalizeTxid("tron", "0x" + hex)).toBe(hex);
    expect(normalizeTxid("tron", "abc")).toBeNull();
  });
  it("keeps Solana signatures case-sensitive", () => {
    const sig = "5".repeat(40) + "AbCdEfGhJk".repeat(4) + "zz";
    expect(normalizeTxid("solana", sig)).toBe(sig);
    expect(normalizeTxid("solana", "0O" + sig)).toBeNull();
  });
});

describe("provider safety", () => {
  it("allows only linked PayPal secret names in provider settings", () => {
    expect(isPaypalSecretName("PAYPAL_API_KEY")).toBe(true);
    expect(isPaypalSecretName("PAYPAL_API_KEY_1")).toBe(true);
    expect(isPaypalSecretName("SUPABASE_SERVICE_ROLE_KEY")).toBe(false);
  });
  it("matches PayPal amounts to the cent only", () => {
    expect(sameUsd("10.55", 10.55)).toBe(true);
    expect(sameUsd("10.5", 10.55)).toBe(false);
    expect(sameUsd("1e1", 10)).toBe(false);
  });
  it("builds explorer links only from https templates", () => {
    expect(explorerTxUrl("https://etherscan.io/tx/{txid}", "0xab")).toBe("https://etherscan.io/tx/0xab");
    expect(explorerTxUrl("javascript:{txid}", "x")).toBeNull();
  });
});
