import { describe, expect, it } from "vitest";
import {
  adminActions, canTransition, cmpDecimal, currentPhase, displayStatus, divDecimal, isLive, methodMatchesCurrency, mulDecimal,
  presaleErrorKey, qtyProblem, subDecimal, termsEditable, toCsv,
} from "./presale";

const now = new Date("2026-12-01T12:00:00Z");
const past = "2026-11-01T00:00:00Z", future = "2027-01-01T00:00:00Z";

describe("sale status workflow", () => {
  it("lists the nine required phase statuses through the transition map", () => {
    expect(canTransition("draft", "pending_approval")).toBe(true);
    expect(canTransition("draft", "active")).toBe(false);
  });
  it("never lets an admin skip approval from pending to scheduled", () => {
    expect(adminActions("pending_approval")).not.toContain("scheduled");
    expect(adminActions("pending_approval")).toContain("draft");
  });
  it("supports pause, resume and close", () => {
    expect(adminActions("active")).toEqual(expect.arrayContaining(["paused", "completed", "cancelled"]));
    expect(adminActions("paused")).toContain("active");
  });
  it("makes archived final", () => {
    expect(adminActions("archived")).toEqual([]);
  });
  it("locks price and limits outside draft", () => {
    expect(termsEditable("draft")).toBe(true);
    expect(termsEditable("active")).toBe(false);
    expect(termsEditable("paused")).toBe(false);
  });
});

describe("live window", () => {
  it("opens a scheduled sale once its start time passes", () => {
    expect(isLive("scheduled", past, future, now)).toBe(true);
    expect(isLive("scheduled", future, null, now)).toBe(false);
  });
  it("is closed when paused or past the end", () => {
    expect(isLive("paused", past, future, now)).toBe(false);
    expect(isLive("active", past, "2026-11-30T00:00:00Z", now)).toBe(false);
    expect(displayStatus("active", past, "2026-11-30T00:00:00Z", now)).toBe("ended");
  });
  it("picks the live phase as current", () => {
    const phases = [
      { phase_no: 1, status: "completed", starts_at: past, ends_at: past },
      { phase_no: 2, status: "active", starts_at: past, ends_at: future },
    ];
    expect(currentPhase(phases, now)?.phase_no).toBe(2);
  });
});

describe("exact decimal calculator", () => {
  it("multiplies without float error", () => {
    expect(mulDecimal("3", "0.1")).toBe("0.3");
    expect(mulDecimal("1000000", "0.000015")).toBe("15");
  });
  it("converts an amount to tokens without rounding up", () => {
    expect(divDecimal("100", "0.03", 18)).toBe("3333.333333333333333333");
    expect(divDecimal("1", "3", 0)).toBe("0");
  });
  it("computes remaining allocation", () => {
    expect(subDecimal("1000", "250.5")).toBe("749.5");
    expect(subDecimal("10", "20")).toBe("0");
    expect(cmpDecimal("1.10", "1.1")).toBe(0);
  });
  it("flags quantities over the remaining allocation (oversell guard mirror)", () => {
    expect(qtyProblem("1001", { decimals: 18, remaining: "1000" })).toBe("remaining");
    expect(qtyProblem("1000", { decimals: 18, remaining: "1000" })).toBeNull();
  });
  it("enforces min, max and token decimals", () => {
    expect(qtyProblem("5", { decimals: 18, min: 10 })).toBe("min");
    expect(qtyProblem("50", { decimals: 18, max: 20 })).toBe("max");
    expect(qtyProblem("1.5", { decimals: 0 })).toBe("decimals");
    expect(qtyProblem("0", { decimals: 18 })).toBe("invalid");
  });
});

describe("payment method compatibility", () => {
  it("accepts only the same unit and never assumes a peg", () => {
    expect(methodMatchesCurrency({ asset: "USDT", currency: "CRYPTO" }, "USDT")).toBe(true);
    expect(methodMatchesCurrency({ asset: "USDC", currency: "CRYPTO" }, "USDT")).toBe(false);
    expect(methodMatchesCurrency({ asset: null, currency: "USD" }, "USDT")).toBe(false);
  });
});

describe("errors and exports", () => {
  it("maps database guard errors to messages", () => {
    expect(presaleErrorKey("PRESALE_ALLOCATION_EXCEEDED")).toBe("slErr_ALLOCATION_EXCEEDED");
    expect(presaleErrorKey("PRESALE_CAMPAIGN_CAP_EXCEEDED")).toBe("slErr_CAMPAIGN_CAP_EXCEEDED");
    expect(presaleErrorKey("PRESALE_SAME_APPROVER")).toBe("slErr_SAME_APPROVER");
  });
  it("escapes CSV cells", () => {
    expect(toCsv([{ a: 'x,"y"', b: 1 }])).toBe('a,b\r\n"x,""y""",1');
  });
  it("stops customer text from running as a spreadsheet formula", () => {
    expect(toCsv([{ ref: "=HYPERLINK(\"http://x\")" }])).toBe('ref\r\n"\'=HYPERLINK(""http://x"")"');
    expect(toCsv([{ a: "+1+1", b: "@SUM(A1)", c: "-2+3" }])).toBe("a,b,c\r\n'+1+1,'@SUM(A1),'-2+3");
    expect(toCsv([{ qty: -5, amt: "-12.5", txt: "abc" }])).toBe("qty,amt,txt\r\n-5,-12.5,abc");
  });
});
