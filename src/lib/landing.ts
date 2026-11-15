import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Lang } from "@/lib/i18n";

export type LandingItem = Database["public"]["Tables"]["landing_items"]["Row"];
export type LandingSection = Database["public"]["Tables"]["landing_sections"]["Row"];
export type LandingPage = "home" | "presale";

export const HOME_SECTIONS = ["hero", "token", "docs", "market", "plans", "staking", "store", "news", "cta"] as const;
export const PRESALE_SECTIONS = ["hero", "token", "info", "distribution", "roadmap", "faq", "referral", "promo", "levels", "terms"] as const;
/** Which item lists belong to which page section (used by the admin editor). */
export const ITEM_GROUPS: Record<LandingPage, readonly string[]> = {
  home: ["hero_highlight", "token_fact", "token_point", "doc", "media"],
  presale: ["presale_phase", "distribution", "roadmap", "faq", "referral", "promo", "level", "term"],
};
export const ICONS = ["zap", "shield", "globe", "chart", "tag", "dollar", "layers", "alert", "box", "rocket", "map", "file", "video", "star", "users", "gift"] as const;
export const STATUSES = ["", "live", "progress", "tba", "published", "pending"] as const;

export const landingItemsQuery = queryOptions({
  queryKey: ["landing-items"],
  queryFn: async () => {
    const { data, error } = await supabase.from("landing_items").select("*").order("sort");
    if (error) throw error;
    return data ?? [];
  },
});
export const landingSectionsQuery = queryOptions({
  queryKey: ["landing-sections"],
  queryFn: async () => (await supabase.from("landing_sections").select("*").order("sort")).data ?? [],
});
export const landingSettingsQuery = queryOptions({
  queryKey: ["landing-settings"],
  queryFn: async () => (await supabase.from("landing_settings").select("id, token_image_url, youtube_url, presale_open, updated_at, contract_network, contract_public").eq("id", 1).maybeSingle()).data,
});
/** The token contract, returned only after the admin makes it public. */
export const publicContractQuery = queryOptions({
  queryKey: ["token-contract-public"],
  queryFn: async () => ((await supabase.rpc("public_token_contract")).data ?? [])[0] ?? null,
});
/** Admin-only: the saved (possibly unpublished) contract address. */
export const adminContractQuery = queryOptions({
  queryKey: ["token-contract-admin"],
  queryFn: async () => (await supabase.rpc("admin_token_contract")).data ?? null,
});
export const isEvmAddress = (v: string) => /^0x[0-9a-fA-F]{40}$/.test(v);
export const bscScanUrl = (address: string) => `https://bscscan.com/token/${address}`;

/** Visible items of one list, in admin order. */
export function useLandingItems() {
  const { data = [] } = useQuery(landingItemsQuery);
  return (section: string) => data.filter((i) => i.section === section && i.visible);
}

/** Section keys of a page in admin order; unknown/missing sections fall back to the default order. */
export function useSectionOrder(page: LandingPage) {
  const { data, isFetched } = useQuery(landingSectionsQuery);
  const defaults = page === "home" ? HOME_SECTIONS : PRESALE_SECTIONS;
  if (!isFetched || !data?.length) return [...defaults] as string[];
  return orderSections(data.filter((s) => s.page === page), defaults);
}

export function orderSections(rows: Pick<LandingSection, "key" | "sort" | "visible">[], defaults: readonly string[]) {
  const known = rows.filter((r) => defaults.includes(r.key));
  const missing = defaults.filter((k) => !known.some((r) => r.key === k));
  return [...known.sort((a, b) => a.sort - b.sort).filter((r) => r.visible).map((r) => r.key), ...missing];
}

export const pick = (lang: Lang, fa: string | null | undefined, en: string | null | undefined) =>
  (lang === "fa" ? fa || en : en || fa) ?? "";

/** Returns a privacy-friendly embed URL for a single YouTube video link, or null for channels/other links. */
export function youtubeEmbed(url: string | null | undefined) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host === "youtube.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else if (/^\/(shorts|embed|live)\//.test(u.pathname)) id = u.pathname.split("/")[2] ?? null;
    }
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch {
    return null;
  }
}
