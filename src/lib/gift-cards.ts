import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type GiftRegion = { code: string; name_fa: string; name_en: string; active: boolean; sort: number };
export type ProductExtras = { requires_region: boolean; redeem_guide: string | null; price_usd: number | null };

/** Region codes are 2–6 capital letters (ISO country codes plus EU / GLOBAL). Mirrors the DB check. */
export const REGION_CODE = /^[A-Z]{2,6}$/;
export const isRegionCode = (value: string) => REGION_CODE.test(value);

/** Every region sells at the same database price; rial is shown as toman × 10. */
export const tomanToRial = (toman: number) => toman * 10;

/** The USD conversion fee per dollar that current_prices() adds (documented formula shown to customers). */
export const USD_CONVERSION_FEE_TOMAN = 20000;

export const regionsQuery = queryOptions({
  queryKey: ["gift-regions"],
  queryFn: async () => {
    const { data, error } = await supabase.from("gift_card_regions").select("*").order("sort").order("code");
    if (error) throw error;
    return (data ?? []) as GiftRegion[];
  },
});

export const productExtrasQuery = queryOptions({
  queryKey: ["product-extras"],
  queryFn: async () => {
    const { data, error } = await supabase.from("products").select("sku, requires_region, redeem_guide, price_usd");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((r) => [r.sku, { requires_region: r.requires_region, redeem_guide: r.redeem_guide, price_usd: r.price_usd == null ? null : Number(r.price_usd) }])) as Record<string, ProductExtras>;
  },
});
export const useProductExtras = () => useQuery(productExtrasQuery).data ?? {};
