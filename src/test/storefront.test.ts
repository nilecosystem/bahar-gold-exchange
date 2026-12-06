import { describe, expect, it } from "vitest";
import { categoryGroup, storefrontGroups, storefrontSections } from "@/lib/storefront";

describe("storefront section assignment (digital products only)", () => {
  it("keeps digital products and adds the requested two NILE groups", () => {
    expect(storefrontSections.map((s) => s.id)).toEqual(["digital"]);
    expect(storefrontSections[0]?.groups).toEqual(["gift_cards", "software", "nile_software", "crypto_packages", "other"]);
  });
  it("offers no physical groups such as gold or currency", () => {
    expect(storefrontGroups).not.toContain("gold");
    expect(storefrontGroups).not.toContain("currency");
  });
  it("maps old physical or unassigned groups to other", () => {
    expect(categoryGroup("gold")).toBe("other");
    expect(categoryGroup(undefined)).toBe("other");
  });
  it('preserves the administrator assignment of each NILE section', () => {
    expect(categoryGroup('nile_software')).toBe('nile_software');
    expect(categoryGroup('crypto_packages')).toBe('crypto_packages');
  });
});
