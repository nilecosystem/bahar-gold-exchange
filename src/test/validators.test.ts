import { describe, it, expect } from "vitest";
import { isValidNationalId, isValidCard, isValidMobile } from "@/lib/validators";

describe("national ID", () => {
  it("accepts a valid checksum", () => expect(isValidNationalId("0084575948")).toBe(true));
  it("rejects a wrong check digit", () => expect(isValidNationalId("0084575947")).toBe(false));
  it("rejects repeated digits", () => expect(isValidNationalId("1111111111")).toBe(false));
  it("accepts Persian digits", () => expect(isValidNationalId("۰۰۸۴۵۷۵۹۴۸")).toBe(true));
});

describe("bank card", () => {
  it("accepts a Luhn-valid 16-digit card", () => expect(isValidCard("4111111111111111")).toBe(true));
  it("rejects a bad checksum", () => expect(isValidCard("4111111111111112")).toBe(false));
  it("rejects 15 digits", () => expect(isValidCard("411111111111111")).toBe(false));
});

describe("mobile", () => {
  it("accepts 09 + 9 digits", () => expect(isValidMobile("09121234567")).toBe(true));
  it("rejects missing leading 0", () => expect(isValidMobile("9121234567")).toBe(false));
});
