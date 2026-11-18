import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const COMPLIANCE_STATUSES = ["open", "in_review", "approved", "blocked"] as const;
export type ComplianceStatus = (typeof COMPLIANCE_STATUSES)[number];
export const TOKEN_STATUSES = ["draft", "announced", "presale_ready", "live", "retired"] as const;
export const GEO_STATUSES = ["allowed", "waitlist", "blocked"] as const;
export const CONTINENTS = ["africa", "asia", "europe", "north_america", "south_america", "oceania"] as const;
export const LAUNCH_SWITCHES = ["presale_sales_enabled", "token_distribution_enabled", "airdrop_claims_enabled"] as const;
export type LaunchSwitch = (typeof LAUNCH_SWITCHES)[number];

/** Mirrors public.launch_ready(): required items that are not approved block every launch switch. */
export function launchBlockers<T extends { required: boolean; status: string }>(items: T[]): T[] {
  return items.filter((i) => i.required && i.status !== "approved");
}

export const isTokenSymbol = (s: string) => /^[A-Z0-9]{2,12}$/.test(s);
export const isCountryCode = (s: string) => /^[A-Z]{2}$/.test(s);

export const launchControlsQuery = queryOptions({
  queryKey: ["launch_controls"],
  queryFn: async () => {
    const { data, error } = await supabase.from("launch_controls").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const complianceQuery = queryOptions({
  queryKey: ["compliance_items"],
  queryFn: async () => {
    const { data, error } = await supabase.from("compliance_items").select("*").order("sort");
    if (error) throw error;
    return data ?? [];
  },
});

export const tokensAdminQuery = queryOptions({
  queryKey: ["tokens", "admin"],
  queryFn: async () => {
    const [{ data, error }, { data: contracts }] = await Promise.all([
      supabase.from("tokens").select("id,symbol,name,network,standard,decimals,max_supply,status,contract_status,visible,description_fa,description_en,image_url,contract_public,sort").order("sort"),
      supabase.rpc("token_contracts"),
    ]);
    if (error) throw error;
    const map = new Map((contracts ?? []).map((c) => [c.id, c.contract_address]));
    return (data ?? []).map((t) => ({ ...t, contract_address: map.get(t.id) ?? null }));
  },
});

export const geoRulesQuery = queryOptions({
  queryKey: ["geo_rules"],
  queryFn: async () => {
    const { data, error } = await supabase.from("geo_rules").select("*").order("sort").order("country_code");
    if (error) throw error;
    return data ?? [];
  },
});

export const launchAuditQuery = queryOptions({
  queryKey: ["launch_audit"],
  queryFn: async () => {
    const { data, error } = await supabase.from("commerce_audit").select("id,entity,entity_id,created_at,actor")
      .in("entity", ["launch_controls", "compliance_items", "tokens", "geo_rules", "roadmap_items", "token_documents", "waitlist_regions"]).order("created_at", { ascending: false }).limit(30);
    if (error) throw error;
    return data ?? [];
  },
});
