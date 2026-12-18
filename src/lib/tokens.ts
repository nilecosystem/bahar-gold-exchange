import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Lang } from "@/lib/i18n";

export type RoadmapItem = Database["public"]["Tables"]["roadmap_items"]["Row"];
export type TokenDocument = Database["public"]["Tables"]["token_documents"]["Row"];
export type WaitlistRegion = Pick<Database["public"]["Tables"]["waitlist_regions"]["Row"], "key" | "name_fa" | "name_en" | "open" | "sort">;

/** Public token columns (the contract address is column-revoked and read via token_contracts()). */
const TOKEN_COLS = "id,symbol,name,network,standard,decimals,max_supply,status,contract_status,visible,description_fa,description_en,image_url,contract_public,sort";
export type PublicToken = {
  id: string; symbol: string; name: string; network: string; standard: string; decimals: number; max_supply: number | null;
  status: string; contract_status: string; visible: boolean; description_fa: string | null; description_en: string | null;
  image_url: string | null; contract_public: boolean; sort: number; contract_address: string | null;
};

export const CONTRACT_STATUSES = ["not_deployed", "deployed", "verified"] as const;
export const ROADMAP_STATUSES = ["done", "in_progress", "planned", "tba"] as const;
export const DOC_KINDS = ["whitepaper", "litepaper", "tokenomics", "roadmap", "audit", "legal", "other"] as const;

const NETWORKS: Record<string, string> = {
  bsc: "BNB Smart Chain", eth: "Ethereum", ethereum: "Ethereum", polygon: "Polygon", base: "Base",
  arbitrum: "Arbitrum One", optimism: "Optimism", avalanche: "Avalanche C-Chain", solana: "Solana", tron: "TRON", ton: "TON",
};
/** Human network label; an empty network is reported as not configured (null). */
export function networkLabel(network: string | null | undefined, standard?: string | null) {
  const n = (network ?? "").trim();
  if (!n) return null;
  const name = NETWORKS[n.toLowerCase()] ?? n;
  return standard ? `${name} (${standard})` : name;
}

const EXPLORERS: Record<string, string> = {
  bsc: "https://bscscan.com/token/", eth: "https://etherscan.io/token/", ethereum: "https://etherscan.io/token/",
  polygon: "https://polygonscan.com/token/", base: "https://basescan.org/token/", arbitrum: "https://arbiscan.io/token/",
};
export const explorerUrl = (network: string, address: string) => {
  const base = EXPLORERS[network.toLowerCase()];
  return base ? base + address : null;
};

/**
 * What the public sees for a contract: the address only when one is saved AND published;
 * otherwise the admin-set deployment status (NOT DEPLOYED by default). Nothing is ever invented.
 */
export function contractView(t: Pick<PublicToken, "contract_status" | "contract_public" | "contract_address">) {
  if (t.contract_address && t.contract_public) return { kind: "address" as const, address: t.contract_address };
  return { kind: "status" as const, status: (CONTRACT_STATUSES as readonly string[]).includes(t.contract_status) ? t.contract_status : "not_deployed" };
}

/** Mirrors the geo_rules trigger: token sales may be enabled only for an Allowed country with recorded legal approval. */
export function countrySaleAllowed(r: { status: string; legal_approved: boolean; legal_reference: string | null }) {
  return r.status === "allowed" && r.legal_approved && !!r.legal_reference?.trim();
}

export const tokenSlug = (symbol: string) => symbol.toLowerCase();
export const formatSupply = (n: number | null, lang: Lang) => (n == null ? null : Number(n).toLocaleString(lang === "fa" ? "fa-IR" : "en-US"));

async function withContracts(rows: Omit<PublicToken, "contract_address">[]): Promise<PublicToken[]> {
  const { data } = await supabase.rpc("token_contracts");
  const map = new Map((data ?? []).map((c) => [c.id, c.contract_address]));
  return rows.map((r) => ({ ...r, contract_address: map.get(r.id) ?? null }));
}

export const publicTokensQuery = queryOptions({
  queryKey: ["tokens", "public"],
  queryFn: async () => {
    const { data, error } = await supabase.from("tokens").select(TOKEN_COLS).eq("visible", true).neq("status", "draft").order("sort");
    if (error) throw error;
    return withContracts((data ?? []) as Omit<PublicToken, "contract_address">[]);
  },
});

export const tokenQuery = (symbol: string) => queryOptions({
  queryKey: ["tokens", "one", symbol.toUpperCase()],
  queryFn: async () => {
    const { data, error } = await supabase.from("tokens").select(TOKEN_COLS).eq("symbol", symbol.toUpperCase()).eq("visible", true).neq("status", "draft").maybeSingle();
    if (error) throw error;
    return data ? (await withContracts([data as Omit<PublicToken, "contract_address">]))[0] : null;
  },
});

export const roadmapQuery = queryOptions({
  queryKey: ["roadmap_items"],
  queryFn: async () => {
    const { data, error } = await supabase.from("roadmap_items").select("*").order("sort");
    if (error) throw error;
    return data ?? [];
  },
});

export const documentsQuery = queryOptions({
  queryKey: ["token_documents"],
  queryFn: async () => {
    const { data, error } = await supabase.from("token_documents").select("*").order("sort");
    if (error) throw error;
    return data ?? [];
  },
});

export const waitlistRegionsQuery = queryOptions({
  queryKey: ["waitlist_regions"],
  queryFn: async () => {
    // Public reads go through a narrow definer function; the table itself is admin-only.
    const { data, error } = await supabase.rpc("waitlist_region_list");
    if (error) throw error;
    return (data ?? []) as WaitlistRegion[];
  },
});

export const myWaitlistQuery = (userId: string | undefined) => queryOptions({
  queryKey: ["token_waitlist", "mine", userId ?? "anon"],
  enabled: !!userId,
  queryFn: async () => {
    const { data, error } = await supabase.from("token_waitlist").select("*").eq("user_id", userId!);
    if (error) throw error;
    return data ?? [];
  },
});

/** Maps waitlist guard errors from the database to i18n keys. */
export function waitlistErrorKey(message: string) {
  if (message.includes("WAITLIST_REGION_CLOSED")) return "wlErrClosed" as const;
  if (message.includes("WAITLIST_COUNTRY_RESTRICTED")) return "wlErrRestricted" as const;
  if (message.includes("WAITLIST_TOKEN_UNAVAILABLE")) return "wlErrToken" as const;
  if (message.includes("duplicate") || message.includes("23505")) return "wlErrDuplicate" as const;
  return "genericError" as const;
}

/** ISO 3166-1 alpha-2 codes per waitlist region (names come from Intl.DisplayNames). */
export const REGION_COUNTRIES: Record<string, readonly string[]> = {
  europe: ["AD","AL","AT","BA","BE","BG","BY","CH","CY","CZ","DE","DK","EE","ES","FI","FR","GB","GR","HR","HU","IE","IS","IT","LI","LT","LU","LV","MC","MD","ME","MK","MT","NL","NO","PL","PT","RO","RS","RU","SE","SI","SK","SM","UA","VA"],
  asia: ["AE","AF","AM","AZ","BD","BH","BN","BT","CN","GE","HK","ID","IL","IN","IQ","IR","JO","JP","KG","KH","KP","KR","KW","KZ","LA","LB","LK","MM","MN","MO","MV","MY","NP","OM","PH","PK","PS","QA","SA","SG","SY","TH","TJ","TL","TM","TR","TW","UZ","VN","YE"],
  americas: ["AG","AR","BB","BO","BR","BS","BZ","CA","CL","CO","CR","CU","DM","DO","EC","GD","GT","GY","HN","HT","JM","KN","LC","MX","NI","PA","PE","PR","PY","SR","SV","TT","US","UY","VC","VE"],
  africa: ["AO","BF","BI","BJ","BW","CD","CF","CG","CI","CM","CV","DJ","DZ","EG","ER","ET","GA","GH","GM","GN","GQ","GW","KE","KM","LR","LS","LY","MA","MG","ML","MR","MU","MW","MZ","NA","NE","NG","RW","SC","SD","SL","SN","SO","SS","ST","SZ","TD","TG","TN","TZ","UG","ZA","ZM","ZW"],
};

export function countryName(code: string, lang: Lang) {
  try {
    return new Intl.DisplayNames([lang === "fa" ? "fa" : "en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
