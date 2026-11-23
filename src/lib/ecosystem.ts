import type { DictKey } from "@/lib/i18n";

export const ecosystemPages = {
  about: { title: "ecoAbout", body: "ecoAboutBody", group: "ecosystem" },
  documents: { title: "ecoDocuments", body: "ecoDocumentsBody", group: "documents" },
  roadmap: { title: "ecoRoadmap", body: "ecoRoadmapBody", group: "documents" },
  guides: { title: "ecoGuides", body: "ecoGuidesBody", group: "guides" },
  products: { title: "ecoProducts", body: "ecoProductsBody", group: "products" },
  contact: { title: "ecoChannels", body: "ecoChannelsBody", group: "channels" },
  risk: { title: "ecoRisk", body: "ecoRiskBody", group: "risk" },
  privacy: { title: "ecoPrivacy", body: "ecoPrivacyBody", group: "legal" },
  terms: { title: "ecoTerms", body: "ecoTermsBody", group: "legal" },
  aml: { title: "ecoAml", body: "ecoAmlBody", group: "legal" },
  "redeem-apple": { title: "rgAppleT", body: "rgAppleB", group: "guides" },
  "redeem-google-play": { title: "rgGoogleT", body: "rgGoogleB", group: "guides" },
  "redeem-playstation": { title: "rgPsnT", body: "rgPsnB", group: "guides" },
  "redeem-xbox": { title: "rgXboxT", body: "rgXboxB", group: "guides" },
  "redeem-steam": { title: "rgSteamT", body: "rgSteamB", group: "guides" },
  "redeem-netflix": { title: "rgNetflixT", body: "rgNetflixB", group: "guides" },
  "redeem-spotify": { title: "rgSpotifyT", body: "rgSpotifyB", group: "guides" },
  "redeem-amazon": { title: "rgAmazonT", body: "rgAmazonB", group: "guides" },
  "redeem-razer-gold": { title: "rgRazerT", body: "rgRazerB", group: "guides" },
  "redeem-uber": { title: "rgUberT", body: "rgUberB", group: "guides" },
  "redeem-visa-prepaid": { title: "rgVisaT", body: "rgVisaB", group: "guides" },
} as const satisfies Record<string, { title: DictKey; body: DictKey; group: string }>;

export type EcosystemPage = keyof typeof ecosystemPages;
/** Gift card redeem guide pages; products.redeem_guide stores one of these keys. */
export const redeemGuidePages = (Object.keys(ecosystemPages) as EcosystemPage[]).filter((k): k is Extract<EcosystemPage, `redeem-${string}`> => k.startsWith("redeem-"));
export const isRedeemGuide = (value: string | null | undefined): value is (typeof redeemGuidePages)[number] => !!value && (redeemGuidePages as string[]).includes(value);
export const isEcosystemPage = (value: string): value is EcosystemPage => value in ecosystemPages;
export const SHOPIFY_BRANCH_URL = "https://bahar-coin-marketplace-cs4ty-fb0ky6yf.myshopify.com";