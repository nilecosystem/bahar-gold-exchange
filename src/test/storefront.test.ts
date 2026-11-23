import { describe, expect, it } from "vitest";
import { categoryGroup, storefrontGroups, storefrontSections } from "@/lib/storefront";

describe("storefront section assignment (digital products only)", () => {
  it("has a single digital section with gift cards, software and other", () => {
    expect(storefrontSections.map((s) => s.id)).toEqual(["digital"]);
    expect(storefrontSections[0]?.groups).toEqual(["gift_cards", "software", "other"]);
  });
  it("offers no physical groups such as gold or currency", () => {
    expect(storefrontGroups).not.toContain("gold");
    expect(storefrontGroups).not.toContain("currency");
  });
  it("maps old physical or unassigned groups to other", () => {
    expect(categoryGroup("gold")).toBe("other");
    expect(categoryGroup(undefined)).toBe("other");
  });
});
