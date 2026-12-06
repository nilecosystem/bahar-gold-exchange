import type { DictKey } from "@/lib/i18n";

/** The site sells digital products only; physical goods are not offered. */
export const storefrontGroups = ["gift_cards", "software", "nile_software", "crypto_packages", "other"] as const;
export type StorefrontGroup = typeof storefrontGroups[number];
export const groupLabels: Record<StorefrontGroup, DictKey> = {
  gift_cards: "giftCardsGroup", software: "softwareGroup", other: "otherGroup",
  nile_software: "nileSoftwareGroup", crypto_packages: "cryptoPackagesGroup",
};
export const storefrontSections = [
  { id: "digital", label: "digitalProducts", groups: ["gift_cards", "software", "nile_software", "crypto_packages", "other"] },
] as const;
export function categoryGroup(value: string | null | undefined): StorefrontGroup {
  return storefrontGroups.find((group) => group === value) ?? "other";
}
