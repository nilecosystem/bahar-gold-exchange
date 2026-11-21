import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/types";

// Public, read-only data for SSR pages. Uses the publishable key, so only rows
// allowed by the public (anon) access rules are returned.
function publicClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

type Settings = Record<string, unknown>;

export interface PublicSettings {
  presale_legal_approved: boolean;
  investment_legal_approved: boolean;
  bank_services_enabled: boolean;
  dex_swaps_enabled: boolean;
  marketplace_checkout_enabled: boolean;
  tokenomics_published: boolean;
  token_total_supply_planned: number;
  contact_email: string;
  whitepaper_url: string;
  social_links: Record<string, string>;
}

function toPublicSettings(s: Settings): PublicSettings {
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const links: Record<string, string> = {};
  const raw = s["social_links"];
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === "string" && /^https:\/\//.test(v)) links[k] = v;
    }
  }
  return {
    presale_legal_approved: s["presale_legal_approved"] === true,
    investment_legal_approved: s["investment_legal_approved"] === true,
    bank_services_enabled: s["bank_services_enabled"] === true,
    dex_swaps_enabled: s["dex_swaps_enabled"] === true,
    marketplace_checkout_enabled: s["marketplace_checkout_enabled"] === true,
    tokenomics_published: s["tokenomics_published"] === true,
    token_total_supply_planned: Number(s["token_total_supply_planned"]) || 1_000_000_000_000,
    contact_email: str(s["contact_email"]),
    whitepaper_url: /^https:\/\//.test(str(s["whitepaper_url"])) ? str(s["whitepaper_url"]) : "",
    social_links: links,
  };
}

async function loadSettings(sb: ReturnType<typeof publicClient>): Promise<Settings> {
  const { data, error } = await sb.from("site_settings").select("key, value");
  if (error) throw new Error(error.message);
  const out: Settings = {};
  for (const row of data ?? []) out[row.key] = row.value;
  return out;
}

export const getSiteSettings = createServerFn({ method: "GET" }).handler(async () => {
  return toPublicSettings(await loadSettings(publicClient()));
});

export const getHomeData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [settings, phases, news, contracts, networks] = await Promise.all([
    loadSettings(sb),
    sb.from("presale_phases").select("id, name, price_usd, allocation_tokens, sold_tokens, status, starts_at, ends_at, sort_order").order("sort_order"),
    sb.from("announcements").select("id, title, category, published_at, body").order("published_at", { ascending: false }).limit(3),
    sb.from("token_contracts").select("id, network_code, verified"),
    sb.from("networks").select("code, name, sort_order").order("sort_order"),
  ]);
  return {
    settings: toPublicSettings(settings),
    networks: networks.data ?? [],
    phases: phases.data ?? [],
    news: (news.data ?? []).map((n) => ({ ...n, body: n.body.slice(0, 220) })),
    contracts: contracts.data ?? [],
  };
});

export const getTokenData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [settings, allocations, contracts, networks] = await Promise.all([
    loadSettings(sb),
    sb.from("token_allocations").select("id, label, percent, description, vesting_summary, sort_order").order("sort_order"),
    sb.from("token_contracts").select("id, network_code, address, verified, verified_at, verification_note"),
    sb.from("networks").select("code, name, kind, explorer_url, chain_id"),
  ]);
  return {
    settings: toPublicSettings(settings),
    allocations: allocations.data ?? [],
    contracts: contracts.data ?? [],
    networks: networks.data ?? [],
  };
});

export const getPresaleData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [settings, phases] = await Promise.all([
    loadSettings(sb),
    sb.from("presale_phases").select("*").order("sort_order"),
  ]);
  return {
    settings: toPublicSettings(settings),
    phases: phases.data ?? [],
  };
});

export const getAnnouncements = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("announcements")
    .select("id, title, body, category, published_at")
    .order("published_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const getRegistry = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [assets, networks] = await Promise.all([
    sb.from("assets").select("id, symbol, name, network_code, enabled, deposit_enabled, withdrawal_enabled").order("symbol"),
    sb.from("networks").select("code, name, kind, enabled, sort_order").order("sort_order"),
  ]);
  return { assets: assets.data ?? [], networks: networks.data ?? [] };
});

export const getInvestmentCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [settings, plans] = await Promise.all([
    loadSettings(sb),
    sb
      .from("investment_plans")
      .select("id, name, category, group_label, annual_rate_percent, nile_multiplier, bonus_percent, min_amount_units, min_usd_equivalent, min_amount_usd, max_amount_usd, duration_days, capacity, enabled, sort_order, asset_id")
      .order("sort_order"),
  ]);
  if (plans.error) throw new Error(plans.error.message);
  return { settings: toPublicSettings(settings), plans: plans.data ?? [] };
});
