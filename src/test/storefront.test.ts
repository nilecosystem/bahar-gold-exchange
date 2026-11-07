import { describe, expect, it } from "vitest";
import { categoryGroup, storefrontSections } from "@/lib/storefront";

describe("storefront section assignment", () => {
  it("places gift cards and software in digital products", () => {
    expect(storefrontSections.find((s) => s.id === "digital")?.groups).toEqual(["gift_cards", "software"]);
  });
  it("places gold and physical currencies in physical products", () => {
    expect(storefrontSections.find((s) => s.id === "physical")?.groups).toEqual(["gold", "currency", "other"]);
  });
  it("keeps new unassigned categories visible as physical other", () => {
    expect(categoryGroup(undefined)).toBe("other");
  });
});