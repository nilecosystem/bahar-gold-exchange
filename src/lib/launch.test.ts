import { describe, expect, it } from "vitest";
import { isCountryCode, isTokenSymbol, launchBlockers } from "./launch";

describe("launch gate", () => {
  const all = ["network", "offering_model", "sale_terms", "geo_restrictions", "legal_review"];
  it("blocks launch while any required legal item is not approved", () => {
    const items = all.map((key) => ({ key, required: true, status: key === "legal_review" ? "in_review" : "approved" }));
    expect(launchBlockers(items).map((i) => i.key)).toEqual(["legal_review"]);
  });
  it("allows launch only when every required item is approved", () => {
    expect(launchBlockers(all.map((key) => ({ key, required: true, status: "approved" })))).toHaveLength(0);
  });
  it("ignores optional items", () => {
    expect(launchBlockers([{ key: "x", required: false, status: "open" }])).toHaveLength(0);
  });
});

describe("registry input", () => {
  it("token symbols are 2–12 uppercase letters/digits", () => {
    expect(isTokenSymbol("NILE")).toBe(true);
    expect(isTokenSymbol("nile")).toBe(false);
    expect(isTokenSymbol("N")).toBe(false);
  });
  it("country codes are two uppercase letters", () => {
    expect(isCountryCode("AT")).toBe(true);
    expect(isCountryCode("AUT")).toBe(false);
  });
});
