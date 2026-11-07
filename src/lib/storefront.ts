import type { DictKey } from "@/lib/i18n";

export const storefrontGroups = ["gift_cards", "software", "gold", "currency", "other"] as const;
export type StorefrontGroup = typeof storefrontGroups[number];
export const groupLabels: Record<StorefrontGroup, DictKey> = {
  gift_cards: "giftCardsGroup", software: "softwareGroup", gold: "goldGroup", currency: "currencyGroup", other: "otherGroup",
};
export const storefrontSections = [
  { id: "digital", label: "digitalProducts", groups: ["gift_cards", "software"] },
  { id: "physical", label: "physicalProducts", groups: ["gold", "currency", "other"] },
] as const;
export function categoryGroup(value: string | null | undefined): StorefrontGroup {
  return storefrontGroups.find((group) => group === value) ?? "other";
}