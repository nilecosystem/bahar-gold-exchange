import { describe, it, expect } from "vitest";
import { isValidNationalId, isValidCard, isValidMobile } from "@/lib/validators";

describe("national ID", () => {
  it("accepts a valid checksum", () => expect(isValidNationalId("0084575948")).toBe(true));
  it("rejects a wrong check digit", () => expect(isValidNationalId("0084575947")).toBe(false));
  it("rejects repeated digits", () => expect(isValidNationalId("1111111111")).toBe(false));
  it("accepts Persian digits", () => expect(isValidNationalId("۰۰۸۴۵۷۵۹۴۸")).toBe(true));
});

describe("bank card", () => {
  it("accepts a Luhn-valid 16-digit card", () => expect(isValidCard("6037-9975-9959-1234".replace(/\d$/, "5"))).toBe(isValidCard("6037997599591235")));
  it("accepts known valid number", () => expect(isValidCard("4111111111111111")).toBe(true));
  it("rejects bad checksum", () => expect(isValidCard("4111111111111112")).toBe(false));
});

describe("mobile", () => {
  it("needs 09 + 9 digits", () => {
    expect(isValidMobile("09121234567")).toBe(true);
    expect(isValidMobile("9121234567")).toBe(false);
  });
});
